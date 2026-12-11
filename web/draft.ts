// Read the source of the draft.

import { number, sectionNumber } from "./numbers.ts";
import { date } from "./references.ts";
import { attribute, children, type Element, get, parse, plain, text } from "./xml.ts";

export function load(source: string): Element {
  const root = parse(source);
  addAuthor(root);
  number(root);
  return root;
}

/** The text format ends with the address of the author. */
function addAuthor(root: Element): void {
  const section = parse(
    '<section anchor="authors-addresses" numbered="false"><name>Author\'s Address</name></section>',
  );
  section.appendChild(get(root, "front", "author").cloneNode(true));
  get(root, "back").appendChild(section);
}

/** The number in front of a heading, with the space that follows it. */
export function headingNumber(section: Element): string {
  const label = sectionNumber(section);
  return label && `${label}. `;
}

/** The drawing or packet dump of a figure as text, without empty lines around it. */
export function art(figure: Element): string {
  return text(get(figure, "artwork")).replace(/^\n+/, "").trimEnd();
}

/** A line at the start of the page, with the machine form of a date. */
export interface Detail {
  term: string;
  text: string;
  machine?: string;
}

export type Facts = ReturnType<typeof readFacts>;

export function readFacts(root: Element) {
  const front = get(root, "front");
  const author = get(front, "author");
  const name = attribute(root, "docName").replace(/-\d\d$/, "");
  const shortName = `${attribute(author, "initials")} ${attribute(author, "surname")}`;
  return {
    name,
    title: text(get(front, "title")),
    summary: plain(get(front, "abstract")),
    fullAuthor: attribute(author, "fullname"),
    details: [
      { term: "Document", text: `${name}, individual draft` },
      { term: "Draft of", ...date(get(front, "date")) },
      { term: "Author", text: `${shortName}, ${plain(get(author, "organization"))}` },
    ] satisfies Detail[],
  };
}

/** The numbered parts of the draft, without the abstract and the note. */
export function sections(root: Element): Element[] {
  return [...children(get(root, "middle")), ...children(get(root, "back"))];
}

export function subsections(section: Element): Element[] {
  return children(section, "section", "references");
}

export function references(section: Element): Element[] {
  return children(section, "reference");
}

/** What else is in a section. */
export function blocks(section: Element): Element[] {
  const others = new Set([...children(section, "name"), ...subsections(section), ...references(section)]);
  return children(section).filter((child) => !others.has(child));
}

/** Whether a link in the text stands in brackets. */
export function isCitation(link: Element): boolean {
  return attribute(link, "to") === "reference";
}
