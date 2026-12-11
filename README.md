# SRTLA version 2

With SRTLA, one SRT session goes over several network links at the same time. This repository contains a description of version 2 of the protocol: the packets and the rules that senders and receivers need to follow to work together.

Read it at [srtla2.irlcommons.org](https://srtla2.irlcommons.org/), as [plain text](site/draft-pjeweb-srtla2.txt) or as [Markdown](site/index.html.md). A second page shows [how programs implement it](https://srtla2.irlcommons.org/implementations/), and where they differ from its rules.

It is an individual draft, published for comments. SRTLA was created by the [BELABOX](https://github.com/BELABOX/srtla) project. This is an independent description, and it has no formal standing in the IETF or in any other standards body.

## Comments

Corrections and questions are welcome as [issues](https://github.com/irl-commons/srtla2/issues). Please name the section or the rule, for example ACK-02. For a statement about a program, please name the program, the commit and the line.

## Files

| Path | Content |
| --- | --- |
| `draft-pjeweb-srtla2.xml` | source of the text, in RFCXML |
| `registry/` | packet types, fields and rules as JSON |
| `vectors/` | one test packet for each form of a packet |
| `implementations/` | text and data of the page about the programs, with the source lines for each statement |
| `site/` | built text, pages and Markdown |
| `web/` | generator of the pages and the Markdown, with the style sheet |
| `tools/` | keep the registry, the test packets and the draft in sync, and check the data about the programs |
| `checks/`, `tests/` | [checks of the built files](checks/README.md), and tests of the code |
| `build.ts` | writes every generated file except the plain text |

## Build

```sh
npm ci
npm run build
npm run check
```

This needs Node.js 26 or later, which runs the TypeScript files as they are. When the text changes, `npm run text` rebuilds the plain text with [xml2rfc](https://pypi.org/project/xml2rfc/) 3.35. `npm run validate` runs an HTML validator and, in Chromium, accessibility checks. `npx playwright-core install chromium-headless-shell` installs that Chromium.

GitHub runs `npm run check` and `npm run validate` on every push and pull request. For a tag that begins with `v`, it also keeps the served files and a list of their SHA-256 hashes.

## License

The draft, the page about the programs and the JSON files of that page are licensed under [CC BY 4.0](LICENSE-CONTENT), in all formats. Everything else is licensed under the [MIT License](LICENSE). The JSON files in `registry/` and `vectors/` are also available under [CC BY 4.0](LICENSE-CONTENT).

The licenses above cover only the files in this repository. They grant no patent rights, and IRL Commons takes no position on whether third-party patents or other rights apply to implementing or using the protocol described here. Anyone implementing or deploying it is responsible for checking applicable patents and licenses.
