// Read the page and the Markdown version as the same kind of list: headings, paragraphs, items, art and tables.

import { Marked } from "marked";
import { isDate } from "../web/references.ts";
import { type Attr, all, attribute, children, type Element, find, get, isElement, parse, text } from "../web/xml.ts";
import { Mismatch } from "./mismatch.ts";

const CONTAINERS = ["body", "main", "header", "section", "figure", "div", "ul"];
const HEADINGS = ["h1", "h2", "h3", "h4"] as const;
const PARAGRAPHS = ["p", "address", "figcaption"];
const ATTRIBUTES = ["id", "href", "datetime", "scope", "tabindex", "aria-labelledby"];
const LANGUAGES = ["html lang", "a lang", "a hreflang"];
const CLASSES = ["a.skip", "a.to-contents", "a.rule", "div.scroll"];
const MACHINE_DATE = /^\d{4}(-\d\d){0,2}$/;

/** Words of a heading, paragraph or item, lines of art, rows of words in cells, or an SVG element. */
export type Block =
  | { kind: (typeof HEADINGS)[number] | "paragraph" | "item" | "step" | "definition"; content: string[] }
  | { kind: "art"; content: string[] }
  | { kind: "table"; content: string[][][] }
  | { kind: "drawing"; content: Element };

export function split(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

/** The text of an element, in which <br> counts as a space. */
function textWithBreaks(element: Element): string {
  const parts = [...element.childNodes].map((node) => (isElement(node) ? textWithBreaks(node) : text(node)));
  return element.localName === "br" ? " " : parts.join("");
}

export function words(element: Element): string[] {
  return split(textWithBreaks(element));
}

/** The elements in an element that has no text of its own. */
function elements(parent: Element): Element[] {
  const loose = [...parent.childNodes].filter((node) => !isElement(node)).flatMap((node) => split(text(node)));
  if (loose.length) throw new Mismatch(`text directly in <${parent.localName}>: ${loose.join(" ")}`);
  return children(parent);
}

function rows(table: Element): string[][][] {
  const parts = elements(table).filter((part) => part.localName !== "caption");
  return parts.flatMap(elements).map((row) => elements(row).map(words));
}

function art(element: Element): string[] {
  const [, lines = ""] = /^\n*(.*?)\n*$/s.exec(text(element)) ?? [];
  return lines.split("\n");
}

function steps(list: Element): string[][] {
  const start = Number(list.getAttribute("start") ?? 1);
  return elements(list).map((item, index) => [`${start + index}.`, ...words(item)]);
}

function pairs(list: Element): string[][] {
  const parts = elements(list).map(words);
  return Array.from({ length: Math.ceil(parts.length / 2) }, (_, index) =>
    parts.slice(2 * index, 2 * index + 2).flat(),
  );
}

function table(element: Element): Block[] {
  const caption = find(element, "caption");
  const listed: Block[] = [{ kind: "table", content: rows(element) }];
  return caption ? [...listed, { kind: "paragraph", content: words(caption) }] : listed;
}

function blocks(element: Element): Block[] {
  const name = element.localName ?? "";
  if (CONTAINERS.includes(name)) return elements(element).flatMap(blocks);
  const heading = HEADINGS.find((tag) => tag === name);
  if (heading) return [{ kind: heading, content: words(element) }];
  if (PARAGRAPHS.includes(name)) return [{ kind: "paragraph", content: words(element) }];
  switch (name) {
    case "li":
      return [{ kind: "item", content: words(element) }];
    case "ol":
      return steps(element).map((content) => ({ kind: "step", content }));
    case "dl":
      return pairs(element).map((content) => ({ kind: "definition", content }));
    case "pre":
      return [{ kind: "art", content: art(element) }];
    case "svg":
      return [{ kind: "drawing", content: element }];
    case "table":
      return table(element);
    case "nav":
      return [];
    default:
      throw new Mismatch(`no rule to read <${name}>`);
  }
}

/** The name of an element with its class. */
function label(element: Element): string {
  return [element.localName, element.getAttribute("class")].filter(Boolean).join(".");
}

function requireParts(parent: Element, ...allowed: string[]): void {
  const found = elements(parent).map(label).join(", ");
  if (!allowed.includes(found)) throw new Mismatch(`unexpected parts of <${parent.localName}>: ${found}`);
}

/** The main part of a page that has nothing else but the skip link and the footer. */
function mainPart(root: Element): Element {
  const body = get(root, "body");
  requireParts(body, "a.skip, main, footer");
  return get(body, "main");
}

function* walkWithoutDrawings(element: Element): Generator<Element> {
  if (element.localName === "svg") return;
  yield element;
  for (const child of children(element)) yield* walkWithoutDrawings(child);
}

function isKnown(element: Element, { name, value }: Attr): boolean {
  if (name === "class") return CLASSES.includes(label(element));
  if (name === "role") return label(element) === "div.scroll" && value === "region";
  return ATTRIBUTES.includes(name) || LANGUAGES.includes(`${element.localName} ${name}`);
}

/** No attribute hides or changes words. Only the two links that are no part of the text can look like them. */
function checkAttributes(root: Element): void {
  const parts = [root, ...walkWithoutDrawings(get(root, "body"))];
  const unknown = parts.flatMap((part) => [...part.attributes].filter((attribute) => !isKnown(part, attribute)));
  if (unknown.length) throw new Mismatch(`attributes that can change the text: ${unknown}`);
  const links = parts.map(label).filter((name) => /^a\.(?!rule)/.test(name));
  if (links.join() !== "a.skip,a.to-contents") throw new Mismatch(`unexpected links: ${links}`);
}

/** The machine form of a date is the date in the text. Without one, the text itself is for machines. */
function checkDate(time: Element): void {
  const machine = time.getAttribute("datetime") ?? text(time);
  const parts = machine.split("-").length;
  const readable = new Date(machine).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    year: "numeric",
    month: parts > 1 ? "long" : undefined,
    day: parts > 2 ? "numeric" : undefined,
  });
  const isSame = [readable, machine].includes(text(time));
  if (!MACHINE_DATE.test(machine) || !isDate(machine) || !isSame) {
    throw new Mismatch(`date "${text(time)}", for machines ${machine}`);
  }
}

export function page(source: string): Block[] {
  const root = parse(source, "text/html");
  checkAttributes(root);
  for (const time of all(root, "time")) checkDate(time);
  return blocks(mainPart(root));
}

/** HTML in the Markdown file counts as text. */
const reader = new Marked({
  renderer: { html: ({ text }) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;") },
});

export function render(markdown: string): Element {
  return parse(`<body>${reader.parse(markdown)}</body>`, "text/html");
}

export function markdown(source: string): Block[] {
  return blocks(render(source));
}

/** The links to other pages, each with its words and its target. Markdown has no others. */
export function pageLinks(source: string): string[] {
  return links(mainPart(parse(source, "text/html")));
}

export function markdownLinks(source: string): string[] {
  return links(render(source));
}

function links(root: Element): string[] {
  const outside = all(root, "a").filter((link) => !attribute(link, "href").startsWith("#"));
  return outside.map((link) => `${text(link)} -> ${attribute(link, "href")}`);
}

function* entries(list: Element): Generator<string[]> {
  for (const item of elements(list)) {
    requireParts(item, "a", "a, ol");
    yield words(get(item, "a"));
    for (const nested of children(item, "ol")) yield* entries(nested);
  }
}

/** The heading and the entries of the only table of contents. */
export function contents(source: string): string[][] {
  const [nav, ...more] = all(mainPart(parse(source, "text/html")), "nav");
  if (!nav || more.length) throw new Mismatch("not one table of contents");
  requireParts(nav, "h2, ol, a.to-contents");
  return [words(get(nav, "h2")), ...entries(get(nav, "ol"))];
}
