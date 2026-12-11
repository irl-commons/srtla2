// Read XML and HTML, and find elements in it.

import { type Attr, DOMParser, type Element, Node } from "@xmldom/xmldom";

export type { Attr, Element };

const NOTES: number[] = [Node.COMMENT_NODE, Node.PROCESSING_INSTRUCTION_NODE];

export function parse(source: string, type: "text/xml" | "text/html" = "text/xml"): Element {
  const root = new DOMParser({ onError: fail }).parseFromString(source, type).documentElement;
  if (!root) throw new Error("no element");
  removeNotes(root);
  return root;
}

/** Comments and processing instructions are not part of the text. */
function removeNotes(parent: Node): void {
  for (const node of [...parent.childNodes]) {
    if (NOTES.includes(node.nodeType)) parent.removeChild(node);
    else removeNotes(node);
  }
}

function fail(_level: string, message: string): never {
  throw new Error(message);
}

export function isElement(node: Node): node is Element {
  return node.nodeType === node.ELEMENT_NODE;
}

/** The elements directly in an element, all of them or those with one of the names. */
export function children(parent: Element, ...names: string[]): Element[] {
  const elements = [...parent.childNodes].filter(isElement);
  return names.length ? elements.filter((element) => names.includes(element.localName ?? "")) : elements;
}

/** An element and all elements inside, in the order of the document. */
export function* walk(element: Element): Generator<Element> {
  yield element;
  for (const child of children(element)) yield* walk(child);
}

export function all(root: Element, ...names: string[]): Element[] {
  return [...walk(root)].filter((element) => names.includes(element.localName ?? ""));
}

/** The first element at a path of names below an element. */
export function find(root: Element, ...path: string[]): Element | undefined {
  return path.reduce<Element | undefined>((element, name) => element && children(element, name)[0], root);
}

export function get(root: Element, ...path: string[]): Element {
  const found = find(root, ...path);
  if (!found) throw new Error(`no <${path.join("><")}> in <${root.localName}>`);
  return found;
}

export function text(node: Node): string {
  return node.textContent ?? "";
}

/** The text of an element with single spaces between the words. */
export function plain(element: Element): string {
  return text(element).trim().replace(/\s+/g, " ");
}

export function attribute(element: Element, name: string): string {
  const value = element.getAttribute(name);
  if (value === null) throw new Error(`no ${name} in <${element.localName}>`);
  return value;
}
