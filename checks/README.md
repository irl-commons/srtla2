# Checks

`npm run check` fails if one of these does not hold:

- The page, the Markdown version and the text file have the same headings, paragraphs, lists, tables, captions and references, in the same order and word for word.
- The text art in the Markdown version and in the text file is the same, character by character, including empty lines. Every drawing on the page matches the one generated from this text art. The check runs the same generator again, so it can't find mistakes in the generator itself. The tests look for those. They compare two small drawings with versions written by hand, and they check the number of labels, lines and arrowheads in all ten drawings against a count made by hand. They also store a SHA-256 hash of each of the ten drawings. When a drawing changes, the test fails until its hash in `tests/drawings.test.ts` is updated. Look at the new drawing before you update the hash.
- Every drawing uses its caption as its screen reader name, and has the description that `web/page.ts` lists for it.
- The implementations page and its Markdown version have the same content.
- The links on each page and in its Markdown version have the same targets.
- The pages hide no words. Comments do not count as text, and only known attributes and classes are allowed. Every machine-readable date matches the date in the text.
- The hidden description of Figure 10 has the states and the arrow labels of the drawing. The checks do not compare where an arrow starts and ends.
- The table of packet types and the packet drawings match the types, directions, lengths, fields and values in `registry/packets.json`. Every form of a packet has a test packet, and every test packet is an example of a form. The notes in that file, such as units and meanings, are not compared.
- The rules in the draft match `registry/requirements.json`, and the test packets match `vectors/vectors.json`.
- The table of contents lists every section, except for those on the implementations page that are named after a rule. Every paragraph, list item and rule has an ID. No ID is used twice. The IDs on the page of the standard match `ids.txt`, in the same order, so that links from other sites keep working.
- Every link inside the pages has a target that exists. A link that names the number of a section, figure, table, rule or reference goes to that item. A link that names a commit goes to that commit, and one that names lines of a file goes to those lines.
- Every program and SRT library in `implementations/` has a commit and a date, and the page shows both. Every difference has a program, a rule of the standard that applies to its role, and source lines. The page shows each difference under its rule, with links to its source lines on GitHub, and with the verdict of the tests if the program failed them on that rule. It shows no other differences.
- Every paragraph and table that names a program has source lines or commits for it in `evidence.json`, or an entry there saying that the program is only mentioned. The checks do not read the source code of the programs.
- The section Common divergences of the implementations page has its evidence in the test results instead. Each of its items leads first to a rule and gives one count, such as "5 of the 6 senders tested": how many programs in that role have the verdict fail on the rule in `results.json`, which the tables show as "not followed" for a SHOULD rule, out of those with a verdict on it. It names every program with that verdict, and only programs with a result. Programs with the same receiver (`same_receiver` in `programs.json`) count once and need the same verdict.
- The implementations page has the address for corrections. It loads only its style sheet, and has no script. That style sheet is the standard's style sheet, followed by the rules for this page. Its folder contains only the files that belong to it.
- If there is a `results.json` with test results, the file `results.json.sha256` next to it contains the output of `sha256sum results.json`. `results.json` has only the fields listed in `tools/results.ts`, and it includes the SHA-256 hash of `registry/requirements.json`. Each result has a listed commit of the program, a rule that applies to its role, a verdict and a date. The page shows every verdict with the level of its rule, and no other verdicts.
- Next to `results.json` is `labels.json`, with its own `labels.json.sha256`. It has the same tests as `results.json` and the SHA-256 hash of `results.json`. Each label belongs to an inconclusive result, and a label `blocked` names only rules that the program failed in its role. Counts with the label `measured` are those of SEC-06, with 2000 REG2 in each trial that finished, and at most one for each trial. The page shows the label in place of `inconclusive`.
- The built files in `site/`, `registry/` and `vectors/` match what `npm run build` writes. This covers what the other checks do not read, such as the footers.
- The head of each page has its title and its abstract, and `llms.txt` has those of the standard. The links in `llms.txt` point to files the site serves, including the Markdown version and the text file.

`npm run validate` runs html-validate on the pages. In Chromium, it runs axe and looks for pages that scroll sideways, for text under 11 pixels and for focused links that are covered. It does so in both colour schemes, at four widths from 1280 to 320 pixels, and with text at 100 % and 200 %.

`node tools/source-lines.ts` fetches every cited file from GitHub at its commit, and lists the cited lines that do not exist, are empty or contain only a comment. It is not part of `npm run check`, because it needs the network. It can't tell whether a line supports the statement.

The checks compare text. They do not open links to other sites, and they do not look at bold type, or at the empty lines between paragraphs of the text file.

## Differences that are allowed

| File | Difference |
| --- | --- |
| Text | page headers and footers, page numbers in the table of contents, empty lines, line breaks, including inside a word after a hyphen or a slash |
| Text | the author, the date and the title in the order of the RFC format, and the revision after the document name |
| Page | the link to skip to the first section, the link back to the table of contents, the footer |
| Page | the title of a drawing, which repeats its caption for screen readers, and the hidden description of Figure 10 |
| Text and Markdown | `*` and `-` in front of list items |
| Page and Markdown | the words Document, Draft of, Author and "individual draft" at the top of the standard |
| Markdown | no table of contents |
| Markdown | angle brackets around a URL stand for a link |
