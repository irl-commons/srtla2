import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { inFolder } from "./helpers.ts";

const FOLDERS = { "no text file": {}, "two text files": { "draft-a.txt": "", "draft-b.txt": "" } };

for (const [name, files] of Object.entries(FOLDERS)) {
  test(name, () => {
    const main = new URL("../checks/main.ts", import.meta.url).pathname;
    const run = inFolder(files, (folder) => spawnSync(process.execPath, [main, folder], { encoding: "utf8" }));
    assert.equal(run.status, 1);
    assert.equal(run.stderr, "failed: not one text file\n");
  });
}
