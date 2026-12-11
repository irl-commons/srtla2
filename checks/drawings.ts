// Compare a drawing on the page with the one that text art gives.

import { draw } from "../web/diagram.ts";
import { all, attribute, type Element, find, get, parse, text } from "../web/xml.ts";
import { Mismatch } from "./mismatch.ts";

const ROW = 16;
const ARROW = /^(?:(\w+) to|To) (\w+): ([\w ]+)$/;

/** The tags and the texts of an element, without the white space between the tags. */
function parts(element: Element | undefined): string[] {
  return String(element).split(/>\s*(?=<)/);
}

/** A drawing has every line, arrowhead and label of the art in its place, and nothing else. links.ts checks its IDs. */
export function compare(svg: Element, art: string[]): void {
  const title = get(svg, "title");
  const names = [attribute(title, "id"), attribute(svg, "aria-describedby")] as const;
  const arrows = find(svg, "desc");
  if (arrows) checkDescription(text(arrows), all(svg, "text"));
  const lines = draw(art.join("\n"), text(title), ...names, arrows && text(arrows));
  const [drawn] = all(parse(`<body>${lines.join("\n")}</body>`, "text/html"), "svg");
  const expected = parts(drawn);
  const found = parts(svg);
  const place = expected.findIndex((part, index) => part !== found[index]);
  if (place >= 0) throw new Mismatch(`drawing "${text(title)}": ${found[place]}, its art gives ${expected[place]}`);
}

/** A description lists the arrows as "state to state: label". These are all labels but those below a state. */
function checkDescription(description: string, labels: Element[]): void {
  const sentences = description.replace(/\.$/, "").split(". ");
  const arrows = sentences.map((sentence) => ARROW.exec(sentence));
  const states = new Set(arrows.flatMap((arrow) => [arrow?.[1], arrow?.[2]]).filter((state) => state !== undefined));
  const baseline = (label: Element) => Number(label.getAttribute("y"));
  const isState = (label: Element) => states.has(text(label));
  const below = labels.filter(isState).map((label) => baseline(label) + ROW);
  const others = labels.filter((label) => !isState(label) && !below.includes(baseline(label))).map(text);
  const described = arrows.map((arrow) => arrow?.[3] ?? "");
  if (others.sort().join() !== described.sort().join() || !states.isSubsetOf(new Set(labels.map(text)))) {
    throw new Mismatch(`labels of a drawing ${others}, description ${description}`);
  }
}
