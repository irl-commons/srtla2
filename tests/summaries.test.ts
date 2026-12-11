import assert from "node:assert/strict";
import { test } from "node:test";
import { check } from "../checks/summaries.ts";
import { assertMismatch, type Change, change, inFolder } from "./helpers.ts";

const PAGE = `\
<!doctype html>
<html>
<head>
<title>Two Packets</title>
<meta name="description" content="Two packets.">
<link rel="canonical" href="https://example.org/">
</head>
<body>
<h1>Two Packets</h1>
<section id="section-abstract"><h2>Abstract</h2><p>Two packets.</p></section>
</body>
</html>
`;
const LLMS = `\
# Two Packets

> Two packets.

- [Markdown](https://example.org/index.html.md): the text
- [Plain text](https://example.org/draft-two-packets.txt): the text
- [Rules](https://example.org/rules.json): all rules
- [Other](https://example.org/other): another page
`;

function checkSummaries(page: string, llms: string, other = PAGE): number {
  const files = {
    "index.html": page,
    "llms.txt": llms,
    "index.html.md": "",
    "draft-two-packets.txt": "",
    "rules.json": "[]",
    "other/index.html": other,
    "../outside.txt": "",
  };
  return inFolder(files, check);
}

const PAGE_CHANGES: Change[] = [
  ["changed title in the head", ["<title>Two", "<title>Three"]],
  ["changed description in the head", ['content="Two', 'content="Three']],
];
const LLMS_CHANGES: Change[] = [
  ["changed title in llms.txt", ["# Two", "# Three"]],
  ["changed summary in llms.txt", ["> Two", "> Three"]],
  ["missing title in llms.txt", ["# ", ""]],
  ["missing summary in llms.txt", ["> ", ""]],
  ["second title in llms.txt", ["# Two Packets", "# Two Packets\n\n# Two Packets"]],
  ["empty llms.txt", [LLMS, ""]],
  ["missing link to the Markdown version", ["index.html.md", "rules.json"]],
  ["missing link to the text file", ["draft-two-packets.txt", "rules.json"]],
  ["link without file", ["rules.json", "missing.json"]],
  ["link out of the folder", ["rules.json", "../outside.txt"]],
  ["link without the site", ["https://example.org/rules", "rules"]],
  ["link to another site", ["https://example.org/rules", "https://example.com/rules"]],
];

test("good summaries", () => {
  assert.equal(checkSummaries(PAGE, LLMS), 4);
});

for (const [name, ...pairs] of PAGE_CHANGES) {
  test(name, () => assertMismatch(() => checkSummaries(change(PAGE, ...pairs), LLMS)));
  test(`${name} of another page`, () => assertMismatch(() => checkSummaries(PAGE, LLMS, change(PAGE, ...pairs))));
}

for (const [name, ...pairs] of LLMS_CHANGES) {
  test(name, () => assertMismatch(() => checkSummaries(PAGE, change(LLMS, ...pairs))));
}
