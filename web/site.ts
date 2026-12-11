// The files of the site.

import { readFileSync } from "node:fs";
import type { Implementations } from "../tools/implementations.ts";
import { type Facts, load, readFacts } from "./draft.ts";
import { escapeAttribute, escapeText } from "./html.ts";
import { implementationFacts } from "./implementations.ts";
import * as markdown from "./markdown.ts";
import * as page from "./page.ts";
import type { Element } from "./xml.ts";

const SITE = "https://srtla2.irlcommons.org";
const STYLE = readFileSync(new URL("style.css", import.meta.url), "utf8");
const IMPLEMENTATIONS_STYLE = readFileSync(new URL("implementations.css", import.meta.url), "utf8");

interface Page {
  title: string;
  description: string;
  stylesheet: string;
  links?: string[];
  body: string;
  formats?: string[];
  related: string;
}

function frame({ title, description, stylesheet, links = [], body, formats = [], related }: Page): string {
  return `\
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeText(title)}</title>
<meta name="description" content="${escapeAttribute(description)}">
${[`<link rel="stylesheet" href="${stylesheet}">`, ...links].join("\n")}
</head>
<body>
${body}
<footer>
${[...formats, '<p>Published by <a href="https://irlcommons.org/">IRL Commons</a>'].map((line) => `  ${line}`).join("\n")}
  · ${related}
  · <a href="https://irlcommons.org/legal-notice">Legal notice</a>
  · <a href="https://irlcommons.org/privacy">Privacy policy</a>
  · <a href="https://irlcommons.org/impressum" hreflang="de" lang="de">Impressum</a>
  · <a href="https://irlcommons.org/datenschutz" hreflang="de" lang="de">Datenschutz</a></p>
</footer>
</body>
</html>
`;
}

function standard(body: string, { name, title, summary, fullAuthor }: Facts): string {
  const links = [
    `<link rel="canonical" href="${SITE}/">`,
    '<link rel="alternate" type="text/markdown" href="index.html.md" title="Markdown">',
    `<link rel="alternate" type="text/plain" href="${name}.txt" title="Plain text">`,
    '<link rel="license" href="https://creativecommons.org/licenses/by/4.0/">',
    `<meta name="author" content="${escapeAttribute(fullAuthor)}">`,
  ];
  const formats = [
    `<p>This document as <a href="${name}.txt">plain text</a>, <a href="index.html.md">Markdown</a> and <a href="${name}.xml">source</a>.`,
    'The <a href="registry/requirements.json">rules</a>, the <a href="registry/packets.json">packets</a> and the <a href="vectors/vectors.json">test packets</a> as JSON.</p>',
  ];
  const related = '<a href="implementations/">Implementations</a>';
  return frame({ title, description: summary, stylesheet: "style.css", links, body, formats, related });
}

function implementations(body: string, { title, summary }: ReturnType<typeof implementationFacts>): string {
  const links = [
    `<link rel="canonical" href="${SITE}/implementations/">`,
    '<link rel="alternate" type="text/markdown" href="index.html.md" title="Markdown">',
    '<link rel="license" href="https://creativecommons.org/licenses/by/4.0/">',
  ];
  const formats = [
    '<p>This page as <a href="index.html.md">Markdown</a>.',
    'The <a href="programs.json">programs</a>, the <a href="differences.json">differences</a>, the <a href="srt-libraries.json">SRT libraries</a> and the <a href="evidence.json">source lines of the text</a> as JSON.</p>',
  ];
  const related = '<a href="../">The standard</a>';
  return frame({ title, description: summary, stylesheet: "style.css", links, body, formats, related });
}

function llms({ name, title, summary }: Facts): string {
  return `\
# ${title}

> ${summary}

This is an individual draft, published for comments by IRL Commons. It is an independent description. SRTLA was created by the BELABOX project. It has no formal standing in the IETF or in any other standards body.

## Standard

- [Complete text in Markdown](${SITE}/index.html.md): packets, registration, data transfer, timers, states, extensions, URIs, error handling and security
- [Complete text as plain text](${SITE}/${name}.txt): the same text in the RFC format

## Data

- [Rules](${SITE}/registry/requirements.json): every rule with its ID, level, role and section
- [Packets](${SITE}/registry/packets.json): packet types, lengths and fields
- [Test packets](${SITE}/vectors/vectors.json): one example for each form of a packet

## Optional

- [Source of the text](${SITE}/${name}.xml): RFCXML
- [Implementations](${SITE}/implementations/): how programs implement SRTLA version 2 and where they differ
`;
}

/** Name and content of each file. */
export function files(source: string): Record<string, string> {
  const root = load(source);
  const facts = readFacts(root);
  return {
    "index.html": standard(page.body(root, facts.title, facts.details), facts),
    "index.html.md": markdown.document(root, facts.title, facts.details),
    "llms.txt": llms(facts),
    "style.css": STYLE,
  };
}

/**
 * The files of the page of implementations, which uses no file outside of its folder.
 * Its style sheet is that of the standard with the rules of this page after it.
 */
export function implementationFiles(root: Element, data: Implementations): Record<string, string> {
  const facts = implementationFacts(root, data);
  return {
    "index.html": implementations(page.body(root, facts.title, facts.details), facts),
    "index.html.md": markdown.document(root, facts.title, facts.details),
    "style.css": `${STYLE}\n${IMPLEMENTATIONS_STYLE}`,
  };
}
