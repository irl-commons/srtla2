// Write the draft as plain Markdown.

import { art, blocks, type Detail, headingNumber, isCitation, references, sections, subsections } from "./draft.ts";
import { captionNumber } from "./numbers.ts";
import { pieces } from "./references.ts";
import { all, attribute, children, type Element, get, isElement, plain, text } from "./xml.ts";

// Text inside a paragraph

// Signs that start emphasis or code
const MARKUP = /[\\`]|\*(?=\S)|(?<!\w)_(?=\S)/g;

export function inline(element: Element): string {
  const parts = [...element.childNodes].map((node) =>
    isElement(node) ? inlineElement(node) : text(node).replace(MARKUP, "\\$&"),
  );
  return parts.join("").replace(/\s+/g, " ").trim();
}

function inlineElement(element: Element): string {
  switch (element.localName) {
    case "xref":
      return isCitation(element) ? `[${attribute(element, "label")}]` : attribute(element, "label");
    case "eref":
      return link(attribute(element, "target"), text(element));
    case "tt":
      return `\`${plain(element)}\``;
    default:
      return plain(element);
  }
}

function link(target: string, label: string): string {
  return label ? `[${label}](${target})` : `<${target}>`;
}

// Blocks

function block(element: Element): string[] {
  switch (element.localName) {
    case "t":
      return [inline(element)].filter(Boolean);
    case "ul":
      return [list(element, () => "-")];
    case "ol":
      return [list(element, (index) => `${index + 1}.`)];
    case "dl":
      return [definitions(element)];
    case "figure":
      return [`\`\`\`text\n${art(element)}\n\`\`\``, caption(element)];
    case "table":
      return [table(element), caption(element)];
    case "author":
      return [`${attribute(element, "fullname")}  \n${text(get(element, "organization"))}`];
    default:
      throw new Error(`no rule to write <${element.localName}>`);
  }
}

function list(element: Element, sign: (index: number) => string): string {
  return children(element)
    .map((item, index) => `${sign(index)} ${inline(get(item, "t"))}`)
    .join("\n");
}

function definitions(element: Element): string {
  const terms = children(element, "dt").map(inline);
  const texts = children(element, "dd").map((text) => inline(get(text, "t")));
  return terms.map((term, index) => definition(term, texts[index] ?? "")).join("\n");
}

function definition(term: string, text: string): string {
  return `- **${term}** ${text}`;
}

function caption(element: Element): string {
  return `${captionNumber(element)}: ${text(get(element, "name"))}`;
}

function table(element: Element): string {
  const [head, ...rows] = all(element, "tr").map((row) => children(row).map(inline));
  const rule = `|${" --- |".repeat(head?.length ?? 0)}`;
  return [row(head ?? []), rule, ...rows.map(row)].join("\n");
}

function row(cells: string[]): string {
  return `| ${cells.map((cell) => cell.replaceAll("|", "\\|")).join(" | ")} |`;
}

function reference(element: Element): string {
  const parts = pieces(element).map((piece) => (piece.kind === "title" ? `*${piece.text}*` : piece.text));
  return `- [${attribute(element, "anchor")}] ${parts.join("")}`;
}

function section(element: Element, level = 2): string[] {
  const listed = references(element).map(reference);
  return [
    `${"#".repeat(level)} ${headingNumber(element)}${text(get(element, "name"))}`,
    ...(listed.length ? [listed.join("\n")] : []),
    ...blocks(element).flatMap(block),
    ...subsections(element).flatMap((child) => section(child, level + 1)),
  ];
}

export function document(root: Element, title: string, details: Detail[]): string {
  const abstract = get(root, "front", "abstract");
  const note = get(root, "front", "note");
  const parts = [
    `# ${title}`,
    details.map(({ term, text }) => definition(term, text)).join("\n"),
    "## Abstract",
    ...blocks(abstract).flatMap(block),
    `## ${text(get(note, "name"))}`,
    ...blocks(note).flatMap(block),
    ...sections(root).flatMap((part) => section(part)),
  ];
  return `${parts.join("\n\n")}\n`;
}
