// Write the draft as HTML.

import { RULE_ID } from "../tools/rules.ts";
import { draw } from "./diagram.ts";
import { art, blocks, type Detail, headingNumber, isCitation, references, sections, subsections } from "./draft.ts";
import { escapeText, link, wrap } from "./html.ts";
import { captionNumber } from "./numbers.ts";
import { type Piece, pieces } from "./references.ts";
import { attribute, children, type Element, get, isElement, text } from "./xml.ts";

/** Where the text says what a drawing shows. */
export const DESCRIPTIONS: Record<string, string> = {
  "fig-overview": "section-3-2",
  "fig-reg1": "section-4.2-3",
  "fig-reg2": "section-4.3-2 section-2-2.12.1",
  "fig-short": "section-4.4-2",
  "fig-ack": "section-4.5-2",
  "fig-keepalive": "section-4.6-2 section-4.6-3",
  "fig-create": "section-5.1-2",
  "fig-probe": "section-5.2-1",
  "fig-sender": "table-3",
  "fig-group": "figure-10-arrows",
  "fig-statistics": "statistics-fields",
};
// The arrows of a drawing that the text does not list, in the words of the drawing
const ARROWS: Record<string, string> = {
  "fig-group":
    "To Pending: REG1. Pending to Active: REG2. Pending to Removed: group timeout. " +
    "Active to Empty: last link out. Empty to Active: REG2. Empty to Removed: group timeout.",
};

type Write<Result> = Record<string, (element: Element) => Result>;

function write<Result>(writers: Write<Result>, element: Element): Result {
  const writer = writers[element.localName ?? ""];
  if (!writer) throw new Error(`no rule to write <${element.localName}>`);
  return writer(element);
}

// Text inside a paragraph

const RULE = new RegExp(`(\\(?)\\b(${RULE_ID})\\b(\\)?)`, "g");
const INLINE: Write<string> = {
  xref: crossReference,
  eref: (element) => link(attribute(element, "target"), text(element) || attribute(element, "target")),
  tt: (element) => `<code>${inline(element)}</code>`,
  bcp14: (element) => `<strong>${escapeText(text(element))}</strong>`,
};

export function inline(element: Element): string {
  const parts = [...element.childNodes].map((node) =>
    isElement(node) ? write(INLINE, node) : textWithRules(text(node)),
  );
  return parts.join("").replace(/\s+/g, " ").trim();
}

/** Escaped text in which every rule ID links to its rule. */
export function textWithRules(value: string): string {
  return escapeText(value).replace(RULE, ruleLink);
}

/** The ID stands alone in brackets where the rule is stated. */
function ruleLink(_match: string, before: string, rule: string, after: string): string {
  const place = before && after ? ` id="${rule}"` : "";
  return `${before}<a class="rule"${place} href="#${rule}">${rule}</a>${after}`;
}

function crossReference(element: Element): string {
  const reference = link(`#${attribute(element, "target")}`, attribute(element, "label"));
  return isCitation(element) ? `[${reference}]` : reference;
}

// Blocks

const BLOCK: Write<string[]> = {
  t: paragraph,
  ul: itemList,
  ol: itemList,
  dl: definitionList,
  figure,
  table,
  author: authorAddress,
};

function id(element: Element): string {
  return attribute(element, "id");
}

function paragraph(element: Element): string[] {
  const content = inline(element);
  return content ? [`<p id="${id(element)}">${content}</p>`] : [];
}

/** An item or a definition with its only paragraph. */
function item(element: Element, tag: string): string {
  const [only, ...more] = children(element);
  if (only?.localName !== "t" || more.length) throw new Error(`not one paragraph in ${id(element)}`);
  return `<${tag} id="${id(only)}">${inline(only)}</${tag}>`;
}

function itemList(element: Element): string[] {
  const items = children(element).map((child) => item(child, "li"));
  return wrap(`<${element.localName} id="${id(element)}">`, items, element.localName ?? "");
}

function definitionList(element: Element): string[] {
  const lines = children(element).map((child) =>
    child.localName === "dt" ? `<dt>${inline(child)}</dt>` : item(child, "dd"),
  );
  return wrap(`<dl id="${id(element)}">`, lines, "dl");
}

function caption(element: Element, tag: string): string {
  const name = get(element, "name");
  const label = `<a id="${id(name)}" href="#${id(element)}">${captionNumber(element)}</a>`;
  const anchor = element.getAttribute("anchor");
  return `<${tag}${anchor ? ` id="${anchor}"` : ""}>${label}: ${escapeText(text(name))}</${tag}>`;
}

function figure(element: Element): string[] {
  const body = [...drawingOrText(element), caption(element, "figcaption")];
  return wrap(`<figure id="${id(element)}" tabindex="0">`, body, "figure");
}

function drawingOrText(element: Element): string[] {
  if (get(element, "artwork").getAttribute("type") !== "ascii-art") return [`<pre>${escapeText(art(element))}</pre>`];
  const anchor = attribute(element, "anchor");
  const description = DESCRIPTIONS[anchor];
  if (!description) throw new Error(`no description of ${anchor}`);
  const title = `${captionNumber(element)}: ${text(get(element, "name"))}`;
  return draw(art(element), title, `${id(element)}-title`, description, ARROWS[anchor]);
}

function table(element: Element): string[] {
  const head = children(get(element, "thead")).map((row) => tableRow(row, "col"));
  const body = children(get(element, "tbody")).map((row) => tableRow(row, "row"));
  const lines = [caption(element, "caption"), ...wrap("<thead>", head, "thead"), ...wrap("<tbody>", body, "tbody")];
  const opening = `<div class="scroll" role="region" tabindex="0" aria-labelledby="${attribute(element, "anchor")}">`;
  return wrap(opening, wrap(`<table id="${id(element)}">`, lines, "table"), "div");
}

/** In a cell, a date such as 2026-12-04 is also one for machines, and no line breaks between a number and its unit. */
function content(cell: Element): string {
  const words = inline(cell);
  if (/^\d{4}-\d\d-\d\d$/.test(words)) return `<time>${words}</time>`;
  return words.replace(/(\d) (?=(s|ms|RTT)\b)/g, "$1&nbsp;");
}

/** The first cell of a row in the body is its heading. */
function tableRow(element: Element, scope: "col" | "row"): string {
  const cells = children(element).map((cell, index) =>
    cell.localName === "th" || index === 0 ? `<th scope="${scope}">${content(cell)}</th>` : `<td>${content(cell)}</td>`,
  );
  return `<tr>${cells.join("")}</tr>`;
}

function authorAddress(element: Element): string[] {
  const organization = text(get(element, "organization"));
  return [`<address>${escapeText(attribute(element, "fullname"))}<br>${escapeText(organization)}</address>`];
}

function time({ text, machine }: { text: string; machine: string }): string {
  return `<time datetime="${machine}">${escapeText(text)}</time>`;
}

function referencePiece(piece: Piece): string {
  switch (piece.kind) {
    case "text":
      return escapeText(piece.text);
    case "title":
      return `<cite>${escapeText(piece.text)}</cite>`;
    case "date":
      return time(piece);
    case "url":
      return link(piece.text, piece.text);
  }
}

function referenceList(elements: Element[]): string[] {
  const lines = elements.flatMap((reference) => {
    const anchor = attribute(reference, "anchor");
    const parts = pieces(reference).map(referencePiece);
    return [`<dt id="${anchor}">[${anchor}]</dt>`, `<dd>${parts.join("")}</dd>`];
  });
  return lines.length ? wrap("<dl>", lines, "dl") : [];
}

function heading(element: Element, level: number): string {
  const name = get(element, "name");
  const title = escapeText(headingNumber(element) + text(name));
  const label = `<a id="${id(name)}" href="#${id(element)}">${title}</a>`;
  return `<h${level} id="${attribute(element, "anchor")}">${label}</h${level}>`;
}

function section(element: Element, level = 2): string[] {
  const lines = [
    heading(element, level),
    ...referenceList(references(element)),
    ...blocks(element).flatMap((block) => write(BLOCK, block)),
    ...subsections(element).flatMap((child) => section(child, level + 1)),
  ];
  return wrap(`<section id="${id(element)}">`, lines, "section");
}

function frontSection(element: Element, headingId: string, title: string): string[] {
  const lines = [
    `<h2 id="${headingId}">${escapeText(title)}</h2>`,
    ...blocks(element).flatMap((block) => write(BLOCK, block)),
  ];
  return wrap(`<section id="${id(element)}">`, lines, "section");
}

function detail({ term, text, machine }: Detail): string {
  return `<dt>${escapeText(term)}</dt><dd>${machine ? time({ text, machine }) : escapeText(text)}</dd>`;
}

function entries(listed: Element[]): string[] {
  const lines = listed.flatMap((element) => {
    const name = get(element, "name");
    const label = link(`#${id(name)}`, headingNumber(element) + text(name));
    const nested = subsections(element).filter((part) => part.getAttribute("toc") !== "exclude");
    return nested.length ? wrap(`<li>${label}`, entries(nested), "li") : [`<li>${label}</li>`];
  });
  return wrap("<ol>", lines, "ol");
}

function tableOfContents(root: Element): string[] {
  const lines = [
    '<h2 id="name-table-of-contents">Table of Contents</h2>',
    ...entries(sections(root)),
    '<a class="to-contents" href="#toc">Contents</a>',
  ];
  return wrap('<nav id="toc" aria-labelledby="name-table-of-contents">', lines, "nav");
}

function nameOfFirst(root: Element): string {
  return text(get(root, "middle", "section", "name"));
}

/** The skip link and the main part of the page. */
export function body(root: Element, title: string, details: Detail[]): string {
  const abstract = get(root, "front", "abstract");
  const note = get(root, "front", "note");
  const noteName = get(note, "name");
  const main = [
    ...wrap("<header>", [`<h1>${escapeText(title)}</h1>`, ...wrap("<dl>", details.map(detail), "dl")], "header"),
    ...frontSection(abstract, "abstract", "Abstract"),
    ...frontSection(note, id(noteName), text(noteName)),
    ...tableOfContents(root),
    ...sections(root).flatMap((part) => section(part)),
  ];
  const skip = `<a class="skip" href="#section-1">Skip to the ${escapeText(nameOfFirst(root).toLowerCase())}</a>`;
  return [skip, ...wrap("<main>", main, "main")].join("\n");
}
