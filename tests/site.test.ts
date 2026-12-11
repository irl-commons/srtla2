// Change every block of the built files, and words in them, and see that the comparison fails.

import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import * as blocks from "../checks/blocks.ts";
import * as markdown from "../checks/markdown.ts";
import * as text from "../checks/text.ts";
import { assertMismatch } from "./helpers.ts";

const SITE = join(import.meta.dirname, "../site");
const [TEXT_FILE = ""] = globSync("draft-*.txt", { cwd: SITE });
const FILES = { page: read("index.html"), markdown: read("index.html.md"), text: read(TEXT_FILE) };
const PAGE = blocks.page(FILES.page);
const MARKDOWN = blocks.markdown(FILES.markdown);
const ART = markdown.withArt(PAGE, MARKDOWN);
const CONTENTS = blocks.contents(FILES.page);
const IMPLEMENTATIONS = { page: read("implementations/index.html"), markdown: read("implementations/index.html.md") };
const PLACES = 30;

function read(file: string): string {
  return readFileSync(join(SITE, file), "utf8");
}

/** The block with one word, cell or drawing sign changed. */
function changed(block: blocks.Block): blocks.Block {
  switch (block.kind) {
    case "drawing":
      throw new Error("a drawing that was not turned into text");
    case "table":
      return {
        ...block,
        content: [...block.content.slice(0, -1), [...(block.content.at(-1) ?? []).slice(0, -1), ["x"]]],
      };
    default:
      return { ...block, content: [...block.content.slice(0, -1), `${block.content.at(-1)}x`] };
  }
}

function assertChangesFound(listed: blocks.Block[], compare: (listed: blocks.Block[]) => void): void {
  compare(listed);
  for (const [index, block] of listed.entries()) assertMismatch(() => compare(listed.with(index, changed(block))));
}

test("blocks of the Markdown version", () => {
  assertChangesFound(MARKDOWN, (listed) => markdown.compare(PAGE, listed));
});

test("blocks of the Markdown version of the implementations", () => {
  const page = blocks.page(IMPLEMENTATIONS.page);
  assertChangesFound(blocks.markdown(IMPLEMENTATIONS.markdown), (listed) => markdown.compare(page, listed));
});

test("blocks of the text file", () => {
  assertChangesFound(ART, (listed) => text.compare(FILES.text, listed, CONTENTS));
});

test("files", () => {
  markdown.compare(PAGE, MARKDOWN);
  text.compare(FILES.text, ART, CONTENTS);
});

/** Each of these words is missed if it is taken out. */
function assertWordsMissed(source: string, pattern: RegExp, compare: (changed: string) => void, message: RegExp): void {
  const words = [...source.matchAll(pattern)];
  const step = Math.floor(words.length / PLACES);
  for (const { 0: word, index } of words.filter((_, place) => place % step === 0)) {
    assert.throws(() => compare(source.slice(0, index) + source.slice(index + word.length)), { message });
  }
}

const IN_FRONT_OF_FOOTER = /(?<=<(?:p|li|dd|td|th|h[1-4]|code|strong)\b[^>]*>[^<]*) *\b\w+(?=.*<footer>)/gs;

for (const [name, { page, markdown: plain }] of Object.entries({ standard: FILES, implementations: IMPLEMENTATIONS })) {
  test(`words in the page: ${name}`, () => {
    const listed = blocks.markdown(plain);
    const compare = (changed: string) => markdown.compare(blocks.page(changed), listed);
    assertWordsMissed(page, IN_FRONT_OF_FOOTER, compare, /, Markdown |\nMarkdown /);
  });

  test(`words in the Markdown version: ${name}`, () => {
    const listed = blocks.page(page);
    const compare = (changed: string) => markdown.compare(listed, blocks.markdown(changed));
    assertWordsMissed(plain, / \w+/g, compare, /, Markdown |\nMarkdown |, its art gives |^a \+ with one line only/);
  });
}

test("words in the text file", () => {
  const notInPageHeadersAndFooters = /(?<!\f\n.*|\[Page) \w+(?!.*\[Page )/g;
  const compare = (changed: string) => text.compare(changed, ART, CONTENTS);
  assertWordsMissed(FILES.text, notInPageHeadersAndFooters, compare, /, near: /);
});
