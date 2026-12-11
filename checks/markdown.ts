// Compare the Markdown version with the page, block by block.

import { isDeepStrictEqual } from "node:util";
import type { Block } from "./blocks.ts";
import * as drawings from "./drawings.ts";
import { Mismatch } from "./mismatch.ts";

/** Markdown takes the angle brackets around a URL as a sign for a link. */
function withoutBrackets(words: string[]): string[] {
  return words.map((word) => word.replace(/^<(https?:\/\/.*)>/, "$1"));
}

/** The blocks of the page with the art of the Markdown version in place of the drawings. */
export function withArt(page: Block[], markdown: Block[]): Block[] {
  return page.map((block, index) => (block.kind === "drawing" ? (markdown[index] ?? block) : block));
}

export function compare(page: Block[], markdown: Block[]): void {
  for (let index = 0; index < Math.max(page.length, markdown.length); index++) {
    const ours = page[index];
    const theirs = markdown[index];
    if (!ours || !theirs) throw new Mismatch(`only on one side: ${show(ours ?? theirs)}`);
    compareBlocks(ours, theirs);
  }
}

/** A link has the same words and leads to the same place on both sides. */
export function compareLinks(page: string[], markdown: string[]): void {
  for (let index = 0; index < Math.max(page.length, markdown.length); index++) {
    if (page[index] !== markdown[index]) throw new Mismatch(`link: page ${page[index]}, Markdown ${markdown[index]}`);
  }
}

function show(block: Block | undefined): string {
  return `${block?.kind} ${block?.kind === "drawing" ? "" : JSON.stringify(block?.content)}`;
}

function compareTables(page: string[][][], markdown: string[][][]): void {
  for (let row = 0; row < Math.max(page.length, markdown.length); row++) {
    const ours = page[row] ?? [];
    const theirs = markdown[row] ?? [];
    for (let column = 0; column < Math.max(ours.length, theirs.length); column++) {
      if (!isDeepStrictEqual(ours[column], theirs[column])) {
        const cells = `page ${ours[column]?.join(" ")}, Markdown ${theirs[column]?.join(" ")}`;
        throw new Mismatch(`table row ${row + 1}, column ${column + 1}: ${cells}`);
      }
    }
  }
}

/** The block of the page as it looks in Markdown. */
function expected(block: Block): Block {
  return block.kind === "definition" ? { kind: "item", content: withoutBrackets(block.content) } : block;
}

function compareBlocks(page: Block, markdown: Block): void {
  if (page.kind === "drawing" && markdown.kind === "art") {
    drawings.compare(page.content, markdown.content);
    return;
  }
  if (page.kind === "table" && markdown.kind === "table") compareTables(page.content, markdown.content);
  if (!isDeepStrictEqual(expected(page), markdown))
    throw new Mismatch(`page ${show(page)}\nMarkdown ${show(markdown)}`);
}
