// Draw text art as small SVG in the colour of the text around it.

import { escapeText } from "./html.ts";

const COLUMN = 8;
const ROW = 16;
const EM = 16;
const FONT_SIZE = 13;
const DESCENT = 4;
const MARGIN = 1;

const FLAT = /<?[-+]{2,}>?/g;
const UPRIGHT = /\^?(?:[|+]{2,}|\|)v?/g;
const LABEL = /[^ \0]+(?: [^ \0]+)*/g;
const RULER = /^\d( \d)+$/;

type Point = [x: number, y: number];
type Line = [from: Point, to: Point];

// Where the arrowheads point
const HEADS: Record<string, Point> = { ">": [1, 0], "<": [-1, 0], v: [0, 1], "^": [0, -1] };
const HEAD_LENGTH = 12;
const HEAD_WIDTH = 11.2;

/** Signs next to each other and the place of the first one. */
interface Run {
  signs: string;
  row: number;
  column: number;
}

interface Stroke {
  signs: string;
  from: Point;
  to: Point;
  line: Line;
}

interface Label {
  text: string;
  left: number;
  baseline: number;
}

interface Drawing {
  lines: Line[];
  heads: Point[][];
  labels: Label[];
}

function middle(row: number, column: number): Point {
  return [(column + 1) * COLUMN, (row + 2) * ROW];
}

function add([x, y]: Point, [right, down]: Point): Point {
  return [x + right, y + down];
}

/** The lines without the margin that all of them have. */
export function dedent(lines: string[]): string[] {
  const margin = Math.min(...lines.map((line) => line.search(/\S/)).filter((indent) => indent >= 0));
  return lines.map((line) => line.slice(margin));
}

/** The columns of the lines, as lines. */
function transpose(lines: string[]): string[] {
  const width = Math.max(...lines.map((line) => line.length));
  return Array.from({ length: width }, (_, column) => lines.map((line) => line[column] ?? " ").join(""));
}

function hide(lines: string[], pattern: RegExp): string[] {
  return lines.map((line) => line.replace(pattern, (run) => "\0".repeat(run.length)));
}

function findRuns(lines: string[], pattern: RegExp): Run[] {
  return lines.flatMap((line, row) =>
    [...line.matchAll(pattern)].map(({ 0: signs, index }) => ({ signs, row, column: index })),
  );
}

/** A line with the middle of its first and its last cell. */
function flatStroke({ signs, row, column }: Run): Stroke {
  const from = middle(row, column);
  const to = middle(row, column + signs.length - 1);
  return { signs, from, to, line: [from, to] };
}

/** An upright line goes on to the edge of its last cell if it meets a flat line there. */
function uprightStroke({ signs, row, column }: Run, lines: string[]): Stroke {
  const end = row + signs.length;
  const from = middle(row, column);
  const to = middle(end - 1, column);
  const above = lines[row - 1]?.[column] === "-" ? -ROW / 2 : 0;
  const below = lines[end]?.[column] === "-" ? ROW / 2 : 0;
  return { signs, from, to, line: [add(from, [0, above]), add(to, [0, below])] };
}

/** The tip of an arrowhead and its two corners. */
function head(sign = "", middle: Point): Point[] {
  const direction = HEADS[sign];
  if (!direction) return [];
  const [right, down] = direction;
  const tip = add(middle, [right * COLUMN, down * ROW]);
  const base = add(tip, [-right * HEAD_LENGTH, -down * HEAD_LENGTH]);
  const side: Point = [(down * HEAD_WIDTH) / 2, (-right * HEAD_WIDTH) / 2];
  return [tip, add(base, side), add(base, [-side[0], -side[1]])];
}

function headsOf({ signs, from, to }: Stroke): Point[][] {
  return [head(signs.at(0), from), head(signs.at(-1), to)].filter((points) => points.length);
}

function readLabels(lines: string[]): Label[] {
  return findRuns(lines, LABEL).map(({ signs, row, column }) => ({
    text: signs,
    left: (column + 0.5) * COLUMN,
    baseline: (row + 2) * ROW + DESCENT,
  }));
}

/** The lines without the signs that are drawn as lines. A + has to be in a flat and in an upright line. */
function withoutLines(lines: string[]): string[] {
  const flat = hide(lines, FLAT);
  const upright = transpose(hide(transpose(lines), UPRIGHT));
  const isLine = (sign?: string) => sign === "\0";
  const rest = (sign: string, row: number, column: number) => {
    const other = upright[row]?.[column];
    if (lines[row]?.[column] === "+" && isLine(sign) !== isLine(other)) {
      throw new Error(`a + with one line only: ${lines[row]}`);
    }
    return isLine(other) ? "\0" : sign;
  };
  return flat.map((line, row) => Array.from(line, (sign, column) => rest(sign, row, column)).join(""));
}

function read(art: string): Drawing {
  const lines = dedent(art.split("\n"));
  const upright = findRuns(transpose(lines), UPRIGHT).map((run) => ({ ...run, row: run.column, column: run.row }));
  const flat = findRuns(lines, FLAT);
  const strokes = [...upright.map((run) => uprightStroke(run, lines)), ...flat.map(flatStroke)];
  return {
    lines: strokes.map((stroke) => stroke.line),
    heads: strokes.flatMap(headsOf).sort(([a = [0, 0]], [b = [0, 0]]) => b[0] - a[0] || b[1] - a[1]),
    labels: readLabels(withoutLines(lines)),
  };
}

function number(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function linePath([[x1, y1], [x2, y2]]: Line): string {
  return `M${number(x1)} ${number(y1)}${x1 === x2 ? `V${number(y2)}` : `H${number(x2)}`}`;
}

function headPath(points: Point[]): string {
  return `M${points.map(([x, y]) => `${number(x)} ${number(y)}`).join("L")}Z`;
}

function labelWidth({ text }: Label): number {
  return text.length * COLUMN;
}

function labelElement(label: Label): string {
  const width = labelWidth(label);
  const fit = RULER.test(label.text) ? ` textLength="${width}"` : "";
  return `<text x="${number(label.left + width / 2)}" y="${label.baseline}"${fit}>${escapeText(label.text)}</text>`;
}

function bounds({ lines, heads, labels }: Drawing): { left: number; top: number; width: number; height: number } {
  const points = [...lines.flat(), ...heads.flat()];
  const xs = [...points.map(([x]) => x), ...labels.flatMap((label) => [label.left, label.left + labelWidth(label)])];
  const ys = [
    ...points.map(([, y]) => y),
    ...labels.flatMap(({ baseline }) => [baseline - FONT_SIZE, baseline + DESCENT]),
  ];
  const left = Math.floor(Math.min(...xs)) - MARGIN;
  const top = Math.floor(Math.min(...ys)) - MARGIN;
  const right = Math.ceil(Math.max(...xs)) + MARGIN;
  const bottom = Math.ceil(Math.max(...ys)) + MARGIN;
  return { left, top, width: right - left, height: bottom - top };
}

/** The lines of an SVG element. Its size follows the size of the text. */
export function draw(art: string, title: string, titleId: string, descriptionId: string, arrows?: string): string[] {
  const drawing = read(art);
  const { left, top, width, height } = bounds(drawing);
  const size = `viewBox="${left} ${top} ${width} ${height}" width="${width / EM}em" height="${height / EM}em"`;
  const description = arrows ? [`  <desc id="${descriptionId}">${escapeText(arrows)}</desc>`] : [];
  const heads = drawing.heads.map(headPath).join("");
  return [
    `<svg ${size} role="img" aria-labelledby="${titleId}" aria-describedby="${descriptionId}">`,
    `  <title id="${titleId}">${escapeText(title)}</title>`,
    ...description,
    `  <path fill="none" stroke="currentColor" d="${drawing.lines.map(linePath).join("")}"/>`,
    ...(heads ? [`  <path fill="currentColor" d="${heads}"/>`] : []),
    `  <g fill="currentColor" font-family="monospace" font-size="${FONT_SIZE}" text-anchor="middle">`,
    ...drawing.labels.map((label) => `    ${labelElement(label)}`),
    "  </g>",
    "</svg>",
  ];
}
