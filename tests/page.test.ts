import assert from "node:assert/strict";
import { test } from "node:test";
import { inline as markdownInline } from "../web/markdown.ts";
import { inline, textWithRules } from "../web/page.ts";
import { authors, date } from "../web/references.ts";
import { parse } from "../web/xml.ts";

test("statement of a rule", () => {
  const expected = 'send it (<a class="rule" id="FMT-02" href="#FMT-02">FMT-02</a>).';
  assert.equal(textWithRules("send it (FMT-02)."), expected);
});

test("reference to a rule", () => {
  assert.equal(textWithRules("(rule KA-02)"), '(rule <a class="rule" href="#KA-02">KA-02</a>)');
});

test("reference in quotation marks", () => {
  assert.equal(textWithRules('"KA-02"'), '"<a class="rule" href="#KA-02">KA-02</a>"');
});

test("several references", () => {
  assert.equal(textWithRules("rules FMT-01 and FMT-02").split("<a ").length, 3);
});

for (const value of ["SHA-256", "802.1AX-2020", "RFC 8174"]) {
  test(`no rule: ${value}`, () => assert.equal(textWithRules(value), value));
}

const INLINE = {
  "escaped text": ["1 &lt; 2 &amp; 3 <tt>a&lt;b</tt>", "1 &lt; 2 &amp; 3 <code>a&lt;b</code>"],
  "line ends and spaces": ["\n  one <tt>two</tt>\n  three\n", "one <code>two</code> three"],
  "key word": ["You <bcp14>MUST NOT</bcp14>.", "You <strong>MUST NOT</strong>."],
  link: [
    '<eref target="https://example.org/?a=1&amp;b=2"/>',
    '<a href="https://example.org/?a=1&amp;b=2">https://example.org/?a=1&amp;b=2</a>',
  ],
  "link with words": ['<eref target="../#KA-02">KA-02</eref>', '<a href="../#KA-02">KA-02</a>'],
};

for (const [name, [source, expected]] of Object.entries(INLINE)) {
  test(name, () => assert.equal(inline(parse(`<t>${source}</t>`)), expected));
}

test("comment", () => {
  const paragraph = parse("<t>one<!-- hidden --> two<?hidden?></t>");
  assert.equal(inline(paragraph), "one two");
  assert.equal(markdownInline(paragraph), "one two");
});

test("signs of Markdown", () => {
  assert.equal(
    markdownInline(parse("<t>a *b* `c` 4 * N REG_ERR _d e*f*</t>")),
    "a \\*b* \\`c\\` 4 * N REG_ERR \\_d e\\*f*",
  );
});

test("links in Markdown", () => {
  const paragraph = parse('<t><eref target="../">the standard</eref>, <eref target="https://example.org/"/></t>');
  assert.equal(markdownInline(paragraph), "[the standard](../), <https://example.org/>");
});

test("unknown element", () => {
  assert.throws(() => inline(parse("<t><blink>no</blink></t>")), /no rule to write <blink>/);
});

const AUTHORS = {
  "Postel, J.": ['<author surname="Postel" initials="J."/>'],
  "Audet, F., Ed. and C. Jennings": [
    '<author surname="Audet" initials="F." role="editor"/>',
    '<author surname="Jennings" initials="C."/>',
  ],
  "Eastlake, D., Schiller, J., and S. Crocker": [
    '<author surname="Eastlake" initials="D."/>',
    '<author surname="Schiller" initials="J."/>',
    '<author surname="Crocker" initials="S."/>',
  ],
  IEEE: ["<author><organization>IEEE</organization></author>"],
};

for (const [expected, sources] of Object.entries(AUTHORS)) {
  test(`authors: ${expected}`, () => assert.equal(authors(sources.map((source) => parse(source))), expected));
}

const DATES = [
  ['year="2020"', "2020", "2020"],
  ['year="2007" month="January"', "January 2007", "2007-01"],
  ['year="2021" month="September" day="7"', "7 September 2021", "2021-09-07"],
  ['year="2021" month="September" day="07"', "7 September 2021", "2021-09-07"],
];

for (const [attributes, text, machine] of DATES) {
  test(`date: ${text}`, () => {
    assert.deepEqual(date(parse(`<date ${attributes}/>`)), { kind: "date", text, machine });
  });
}

const NO_DATES = [
  'year="2021" month="Septembre"',
  'year="2021" month="July" day="x"',
  'year="2021" day="7"',
  'year="2026" month="February" day="31"',
  'year="soon"',
];

for (const attributes of NO_DATES) {
  test(`no date: ${attributes}`, () => assert.throws(() => date(parse(`<date ${attributes}/>`)), /not a date/));
}
