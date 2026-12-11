// Number the parts of the draft in the same way as "xml2rfc --preptool".

import { all, attribute, children, type Element, get, text } from "./xml.ts";

const PARTS_WITHOUT_NUMBER = ["name", "section", "references", "reference"];
const LISTS = ["ul", "ol", "dl", "li", "dd"];

/** Give every part an ID, which can be its anchor, and every link in the text the name of its target. */
export function number(root: Element): void {
  const counters = { figure: 0, table: 0 };

  function numberBlocks(parent: Element, prefix: string): void {
    const blocks = children(parent).filter((child) => !PARTS_WITHOUT_NUMBER.includes(child.localName ?? ""));
    for (const [index, block] of blocks.entries()) {
      const kind = block.localName;
      const isCounted = kind === "figure" || kind === "table";
      const id = isCounted ? `${kind}-${++counters[kind]}` : (block.getAttribute("anchor") ?? `${prefix}${index + 1}`);
      block.setAttribute("id", id);
      if (kind && LISTS.includes(kind)) numberBlocks(block, `${id}.`);
    }
  }

  function numberSection(section: Element, id: string): void {
    section.setAttribute("id", id);
    numberBlocks(section, `${id}-`);
    for (const [index, part] of children(section, "section", "references").entries()) {
      numberSection(part, `${id}.${index + 1}`);
    }
  }

  numberSection(get(root, "front", "abstract"), "section-abstract");
  numberSection(get(root, "front", "note"), "section-note.1");
  const back = get(root, "back");
  const sections = [...children(get(root, "middle"), "section"), ...children(back, "references")];
  for (const [index, section] of sections.entries()) numberSection(section, `section-${index + 1}`);
  for (const [index, section] of children(back, "section").entries()) {
    numberSection(section, `appendix-${String.fromCharCode(65 + index)}`);
  }
  nameHeadings(root);
  nameLinks(root);
}

function nameHeadings(root: Element): void {
  const used = new Set<string>();
  for (const name of all(root, "name")) {
    const id = headingId(text(name), used);
    used.add(id);
    name.setAttribute("id", id);
  }
}

/** 32 characters, up to 40 if another heading starts in the same way, and a number if it is the same. */
function headingId(heading: string, used: Set<string>): string {
  const words = heading
    .replace(/[^\w\s/-]/g, "")
    .trim()
    .toLowerCase();
  const id = `name-${words.replace(/[-\s/]+/g, "-")}`;
  let length = 32;
  while (used.has(id.slice(0, length)) && length < id.length && length < 40) length++;
  const short = id.slice(0, length);
  if (!used.has(short)) return short;
  let copy = 2;
  while (used.has(`${short}-${copy}`)) copy++;
  return `${short}-${copy}`;
}

/** The number in front of a heading: "4.1" or "Appendix A". */
export function sectionNumber(section: Element): string {
  if (section.getAttribute("numbered") === "false") return "";
  return attribute(section, "id").replace("section-", "").replace("appendix-", "Appendix ");
}

/** The number of a figure or table: "Figure 2". */
export function captionNumber(element: Element): string {
  return attribute(element, "id").replace("figure-", "Figure ").replace("table-", "Table ");
}

/** Links to a reference get brackets around them, so they keep the kind of their target. */
function nameLinks(root: Element): void {
  const parts = all(root, "section", "figure", "table", "reference");
  const targets = new Map(parts.map((part) => [part.getAttribute("anchor"), part]));
  for (const link of all(root, "xref")) {
    const target = targets.get(attribute(link, "target"));
    if (!target) throw new Error(`no target for ${attribute(link, "target")}`);
    link.setAttribute("label", linkLabel(target));
    link.setAttribute("to", target.localName ?? "");
  }
}

function linkLabel(target: Element): string {
  if (target.localName === "reference") return attribute(target, "anchor");
  if (target.localName !== "section") return captionNumber(target);
  const label = sectionNumber(target);
  return label.startsWith("Appendix") ? label : `Section ${label}`;
}
