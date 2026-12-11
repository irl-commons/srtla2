// Compare the text file with the blocks of the page, word by word.

import { dedent } from "../web/diagram.ts";
import { type Block, split } from "./blocks.ts";
import { Mismatch } from "./mismatch.ts";

const PAGE_BREAK = /\n+(\S+ +\S+) +\[Page (\d+)\]\n\f\n(.*)\n+/g;
const LAST_FOOTER = /\n+(\S+ +\S+) +\[Page (\d+)\]\n\f?\n?$/;
const CONTENTS_LINE = /^ +(.*?) *(?: \.)* +\d+$/;
const FACTS = 4;

/** The lines without page headers, page footers and the empty lines around them. */
function withoutPages(text: string): string[] {
  const breaks = [...text.matchAll(PAGE_BREAK)];
  const last = LAST_FOOTER.exec(text);
  const footers = [...breaks, ...(last ? [last] : [])];
  const numbers = footers.map(([, , number]) => Number(number));
  if (!last || numbers.some((number, index) => number !== index + 1)) throw new Mismatch(`page numbers: ${numbers}`);
  const names = new Set(footers.map((match) => match[1]));
  const headers = new Set(breaks.map((match) => match[3]));
  if (names.size > 1 || headers.size > 1) throw new Mismatch("page headers or footers differ from page to page");
  return text.replace(PAGE_BREAK, "\n").replace(LAST_FOOTER, "\n").split("\n");
}

/** The rows of a table drawn with + - = and |, each with the lines of its cells, and the signs of its rules. */
function tableRows(grid: string[]): { rows: string[][][]; rules: string[] } {
  const groups: string[][][] = [];
  const rules: string[] = [];
  for (const line of grid.map((gridLine) => gridLine.trim())) {
    if (line.startsWith("+")) {
      const signs = new Set(line.replaceAll("+", ""));
      rules.push([...signs].sort().join(""));
      groups.push([]);
      continue;
    }
    const group = groups.at(-1);
    if (!group) throw new Mismatch(`a row above a table: ${line}`);
    group.push(line.replace(/^\||\|$/g, "").split("|"));
  }
  return { rows: groups.filter((group) => group.length).map(columns), rules };
}

/** The lines of each cell of a row. */
function columns(lines: string[][]): string[][] {
  if (lines.some((line) => line.length !== lines[0]?.length)) throw new Mismatch(`a row of a table: ${lines}`);
  return (lines[0] ?? []).map((_, column) => lines.map((line) => line[column] ?? ""));
}

/** Reads lines of text and compares them with what is expected. */
class Reader {
  lines: string[];
  at = 0;
  restOfLine: string[] = [];

  constructor(lines: string[]) {
    this.lines = lines;
  }

  fail(message: string): never {
    throw new Mismatch(`${message}, near: ${this.lines[this.at - 1]?.trim()}`);
  }

  skipEmpty(): void {
    while (this.at < this.lines.length && !this.lines[this.at]?.trim()) this.at++;
  }

  line(): string {
    this.skipEmpty();
    return this.lines[this.at++] ?? this.fail("the text file ends too early");
  }

  word(): string {
    if (!this.restOfLine.length) this.restOfLine = split(this.line());
    return this.restOfLine.shift() ?? "";
  }

  /** A line may end inside a word, behind a hyphen or a slash. */
  words(expected: string[]): void {
    for (const wanted of expected) {
      let found = this.word();
      while (found !== wanted && !this.restOfLine.length && /[-/]$/.test(found) && wanted.startsWith(found)) {
        found += this.word();
      }
      if (found !== wanted) this.fail(`text file "${found}", page "${wanted}"`);
    }
    if (this.restOfLine.length) this.fail(`more in the text file than on the page: ${this.restOfLine.join(" ")}`);
  }

  art(expected: string[]): void {
    this.skipEmpty();
    const found = this.lines.slice(this.at, this.at + expected.length);
    this.at += found.length;
    if (dedent(found).join("\n") !== dedent(expected).join("\n")) {
      this.fail(`text file\n${found.join("\n")}\npage\n${expected.join("\n")}\n`);
    }
  }

  table(expected: string[][][]): void {
    this.skipEmpty();
    const start = this.at;
    while (/^ +[+|]/.test(this.lines[this.at] ?? "")) this.at++;
    const { rows, rules } = tableRows(this.lines.slice(start, this.at));
    const sizes = (table: unknown[][]) => table.map((row) => row.length).join();
    if (sizes(rows) !== sizes(expected)) this.fail("a table has other rows or columns");
    if (!/^=,=(,-)+$/.test(rules.join())) this.fail(`the rules of a table are drawn as ${rules}`);
    for (const [row, cells] of rows.entries()) {
      for (const [column, lines] of cells.entries()) new Reader(lines).only(expected[row]?.[column] ?? []);
    }
  }

  contents([heading = [], ...entries]: string[][]): void {
    this.words(heading);
    for (const entry of entries) new Reader([CONTENTS_LINE.exec(this.line())?.[1] ?? ""]).words(entry);
  }

  block(block: Block): void {
    if (block.kind === "art") this.art(block.content);
    else if (block.kind === "table") this.table(block.content);
    else if (block.kind === "item") this.words(["*", ...block.content]);
    else if (block.kind === "drawing") this.fail("a drawing that was not turned into text");
    else this.words(block.content);
  }

  end(): void {
    this.skipEmpty();
    if (this.at < this.lines.length) {
      this.at++;
      this.fail("the text file is longer than the page");
    }
  }

  only(expected: string[]): void {
    this.words(expected);
    this.end();
  }
}

/** The top of the text file has the title and the facts of the page in another order. */
function readFront(reader: Reader, facts: Block[]): void {
  const [title = [], document = [], date = [], author = []] = facts.map((fact) =>
    fact.kind === "h1" || fact.kind === "definition" ? fact.content : [],
  );
  const [person = "", organization = ""] = author.slice(1).join(" ").split(", ");
  for (const expected of [split(person), split(organization), date.slice(2), title]) reader.words(expected);
  const name = document[1]?.replace(/,$/, "") ?? "";
  if (document.slice(2).join(" ") !== "individual draft" || reader.word().replace(/-\d\d$/, "") !== name) {
    reader.fail(`the text file is not ${document.slice(1).join(" ")}`);
  }
}

export function compare(text: string, blocks: Block[], contents: string[][]): void {
  const reader = new Reader(withoutPages(text));
  readFront(reader, blocks.slice(0, FACTS));
  const introduction = blocks.findIndex((block) => block.kind === "h2" && block.content[0] === "1.");
  if (introduction < 0) throw new Mismatch("the page has no section 1");
  for (const block of blocks.slice(FACTS, introduction)) reader.block(block);
  reader.contents(contents);
  for (const block of blocks.slice(introduction)) reader.block(block);
  reader.end();
}
