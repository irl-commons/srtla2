// Write a reference as a list of pieces, in the order and wording of the RFC text format.

import { attribute, children, type Element, get, text } from "./xml.ts";

interface TextPiece {
  kind: "text" | "title" | "url";
  text: string;
}

/** A date for readers and for machines. */
interface DatePiece {
  kind: "date";
  text: string;
  machine: string;
}

export type Piece = TextPiece | DatePiece;

const MONTHS = "January February March April May June July August September October November December".split(" ");

function piece(text: string, kind: TextPiece["kind"] = "text"): TextPiece {
  return { kind, text };
}

export function pieces(reference: Element): Piece[] {
  const front = get(reference, "front");
  const parts = [
    [piece(authors(children(front, "author")))],
    [piece('"'), piece(text(get(front, "title")), "title"), piece('"')],
    ...children(reference, "refcontent").map((content) => [piece(text(content))]),
    ...children(reference, "seriesInfo").map((info) => [piece(series(info))]),
    [date(get(front, "date"))],
    [piece("<"), piece(attribute(reference, "target"), "url"), piece(">")],
  ];
  return [...parts.flatMap((part, index) => (index ? [piece(", "), ...part] : part)), piece(".")];
}

export function authors(elements: Element[]): string {
  const names = elements.map((element, index) => author(element, index > 0 && index === elements.length - 1));
  if (names.length < 3) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
}

function author(element: Element, isLastOfMany: boolean): string {
  const surname = element.getAttribute("surname");
  const initials = element.getAttribute("initials");
  if (surname === null) return text(get(element, "organization"));
  const name = isLastOfMany ? `${initials} ${surname}` : `${surname}, ${initials}`;
  return name + (element.getAttribute("role") === "editor" ? ", Ed." : "");
}

function series(info: Element): string {
  const name = attribute(info, "name");
  return name + (name === "Internet-Draft" ? ", " : " ") + attribute(info, "value");
}

/** 2026-02-31 is read as 3 March and is no date. */
export function isDate(machine: string): boolean {
  const date = new Date(machine);
  return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(machine);
}

/** A date with a year, perhaps a month, and perhaps a day. */
export function date(element: Element): DatePiece {
  const year = attribute(element, "year");
  const month = element.getAttribute("month");
  const day = element.getAttribute("day");
  const parts = [year, month && String(MONTHS.indexOf(month) + 1), day].filter((part) => part !== null);
  const machine = parts.map((part) => part.padStart(2, "0")).join("-");
  const text = [day && Number(day), month, year].filter(Boolean).join(" ");
  if ((day && !month) || !isDate(machine)) throw new Error(`not a date: ${text}`);
  return { kind: "date", text, machine };
}
