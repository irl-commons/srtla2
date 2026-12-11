// Look up every cited line of source code at its commit. This needs the network, so "npm run check" leaves it out.
// Usage: node tools/source-lines.ts

import { extname, join } from "node:path";
import { type Implementations, isCommit, pin, readImplementations, type Source } from "./implementations.ts";
import { readRules } from "./rules.ts";

const ROOT = join(import.meta.dirname, "..");
const AT_ONCE = 8;
const GITHUB = "https://github.com/";
const BLOCK_COMMENT = /\/\*.*?\*\//gs;
const WITH_SLASHES = ["c", "cc", "cpp", "go", "h", "hpp", "js", "kt", "kts", "rs", "swift", "ts"];
const WITH_HASH = ["", "cmake", "in", "py", "sh", "toml", "yaml", "yml"];

/** A line of a file, or a commit, and where it is cited. */
export interface Citation {
  source: Source;
  line: string;
  place: string;
}

export function citations({ programs, without_source, libraries, differences, uses, evidence }: Implementations) {
  const sources = [...programs, ...without_source, ...libraries];
  const cite = (id: string, lines: string[], place: string): Citation[] => {
    const source = sources.find((each) => each.id === id);
    if (!source) throw new Error(`unknown program: ${id}`);
    return lines.map((line) => ({ source, line, place }));
  };
  const statements = programs.flatMap((program) =>
    (["receiver", "sender"] as const).flatMap((role) =>
      Object.entries(program[role] ?? {}).map(([field, { lines }]) => ({ program, place: `${role} ${field}`, lines })),
    ),
  );
  return [
    ...sources.flatMap((source) => source.lines.map((line) => ({ source, line, place: "its own lines" }))),
    ...statements.flatMap(({ program, place, lines }) => cite(program.id, lines, place)),
    ...differences.flatMap(({ program, rule, lines }) => cite(program, lines, rule)),
    ...uses.flatMap(({ program, lines }) => cite(program, lines, "SRT code")),
    ...Object.entries(evidence.lines).flatMap(([part, listed]) =>
      Object.entries(listed).flatMap(([id, lines]) => cite(id, lines, part)),
    ),
  ];
}

/** The same lines without their comments. */
function withoutComments(content: string, file: string): string {
  const type = extname(file).slice(1);
  if (WITH_HASH.includes(type)) return content.replace(/#.*/g, "");
  if (!WITH_SLASHES.includes(type)) return content;
  return content.replace(BLOCK_COMMENT, (comment) => comment.replace(/[^\n]/g, "")).replace(/\/\/.*/g, "");
}

export function findProblem(content: string, file: string, line: number): string | undefined {
  const [all = "", code = ""] = [content, withoutComments(content, file)].map((lines) => lines.split("\n")[line - 1]);
  if (line > content.split("\n").length) return "no such line";
  if (!/\w/.test(all)) return "empty";
  return /\w/.test(code) ? undefined : "comment";
}

/** Where GitHub serves the file. The tool knows no other host. */
export function rawUrl(repository: string, commit: string, file: string): string | undefined {
  if (!repository.startsWith(GITHUB)) return undefined;
  return `https://raw.githubusercontent.com/${repository.slice(GITHUB.length)}/${commit}/${file}`;
}

/** Where GitHub describes the entry at the path in the tree of the commit, for a repository on GitHub. */
export function contentsUrl(repository: string, commit: string, path: string): string {
  const at = path.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${repository.slice(GITHUB.length)}/contents/${at}?ref=${commit}`;
}

/** What is wrong with a submodule pin, from GitHub's description of the path. */
export function pinProblem(description: string | undefined, pinned: string): string | undefined {
  if (description === undefined) return "no such path";
  const { type, sha } = JSON.parse(description) as { type?: string; sha?: string };
  if (type !== "submodule") return "not a submodule";
  return sha === pinned ? undefined : "pinned at another commit";
}

async function load(url: string): Promise<string | undefined> {
  const response = await fetch(url);
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

/** The citations of one file, one commit or one submodule pin, looked up once. */
export interface Lookup {
  repository: string;
  commit: string;
  kind: "pin" | "commit" | "file";
  file: string;
  cited: Citation[];
}

/** The lookups, each with what the whole cited line is: "deps/srt@" and a commit is a pin, but with ":1" a line. */
export function lookups(cited: Citation[]): Lookup[] {
  const found = new Map<string, Lookup>();
  for (const citation of cited) {
    const { source, line } = citation;
    const kind = pin(line) ? "pin" : isCommit(line) ? "commit" : "file";
    const file = kind === "file" ? line.replace(/:\d+$/, "") : line;
    const key = [source.repository, source.commit, kind, file].join(" ");
    const lookup = found.get(key) ?? { repository: source.repository, commit: source.commit, kind, file, cited: [] };
    lookup.cited.push(citation);
    found.set(key, lookup);
  }
  return [...found.values()];
}

async function check({ repository, commit, kind, file, cited }: Lookup): Promise<string[]> {
  const url = rawUrl(repository, commit, file);
  if (!url) return cited.map((citation) => show(citation, "not on GitHub"));
  const pinned = kind === "pin" ? pin(file) : undefined;
  if (pinned) {
    const description = await load(contentsUrl(repository, commit, pinned.path));
    const problem = pinProblem(description, pinned.commit);
    return problem ? cited.map((citation) => show(citation, problem)) : [];
  }
  if (kind === "commit") {
    const isThere = (await load(`${repository}/commit/${file}`)) !== undefined;
    return isThere ? [] : cited.map((citation) => show(citation, "no such commit"));
  }
  const content = await load(url);
  return cited.flatMap((citation) => {
    const line = Number(citation.line.split(":").at(-1));
    const problem = content === undefined ? "no such file" : findProblem(content, file, line);
    return problem ? [show(citation, problem)] : [];
  });
}

function show({ source, line, place }: Citation, problem: string): string {
  return `${problem}: ${source.name}, ${line}, cited for ${place}`;
}

async function main(): Promise<void> {
  const rules = readRules(join(ROOT, "registry/requirements.json"));
  const cited = citations(readImplementations(join(ROOT, "implementations"), rules));
  const files = lookups(cited);
  const queue = [...files];
  while (queue.length) {
    const checks = queue.splice(0, AT_ONCE).map((lookup) => check(lookup));
    for (const problem of (await Promise.all(checks)).flat()) {
      console.error(problem);
      process.exitCode = 1;
    }
  }
  console.log(`looked up ${cited.length} lines in ${files.length} files`);
}

if (import.meta.main) await main();
