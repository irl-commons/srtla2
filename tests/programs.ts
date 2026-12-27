// A small example of the data and the text of the page of implementations.

import type { Implementations } from "../tools/implementations.ts";
import type { Rule } from "../tools/rules.ts";

const COMMIT = "0123456789012345678901234567890123456789";

function rule(id: string, role: string, text: string): Rule {
  return { id, level: "MUST", for: role, section: "Packets", outside_test: true, text };
}

function source(id: string, name: string) {
  const repository = `https://example.org/${id}`;
  return { id, name, repository, commit: COMMIT, date: "2025-12-31", lines: [`${id}.c:1`] };
}

export const RULES = [
  rule("FMT-01", "receiver", "A receiver MUST send `1`."),
  rule("FMT-02", "sender", "A sender MUST follow rule FMT-01."),
  rule("FMT-03", "both", "A program MUST stop."),
];

const MADE = { roles: ["receiver"], language: "C", license: "MIT" };

export const DATA: Implementations = {
  date: "2026-01-31",
  programs: [
    {
      ...source("one", "One (C)"),
      ...MADE,
      kind: "separate",
      receiver_name: "One",
      receiver: { links: { text: "8 < 9", lines: ["one.c:8"] } },
    },
    {
      ...source("two", "Two"),
      repository: "https://github.com/example/two",
      ...MADE,
      roles: ["sender", "receiver"],
      kind: "derived",
      based_on: "One (C)",
      tested_commit: "1".repeat(40),
      build: "Built with a patch.",
      sender: { family: { text: "IPv4", lines: ["two.c:4"] } },
    },
  ],
  without_source: [source("three", "Three")],
  differences: [
    { rule: "FMT-01", program: "one", role: "receiver", text: "sends 2", lines: ["one.c:2"] },
    {
      rule: "FMT-01",
      program: "two",
      role: "receiver",
      text: "sends 2",
      lines: ["src/two.c:9", "src/two.c:2", "src/two.c:3"],
    },
    {
      rule: "FMT-01",
      program: "two",
      role: "receiver",
      text: "sends 3",
      lines: ["a/mod.rs:3", "b/mod.rs:4", "2".repeat(40)],
    },
    { rule: "FMT-02", program: "two", role: "sender", text: "follows nothing", lines: ["two.c:5"] },
  ],
  libraries: [{ ...source("lib", "Lib"), version: "1", setting: "FAST", first_nak: "none", repeated_nak: "all" }],
  uses: [{ program: "one", role: "receiver", library: "Lib", settings: "FAST", lines: ["one.c:7"] }],
  evidence: {
    lines: { speed: { one: ["one.c:9"] }, "speed-table": { two: ["two.c:9"] } },
    mentions: { speed: ["two"] },
  },
};

export const PAGE = `\
<rfc>
  <front>
    <title>Two Programs</title>
    <abstract><t>The programs.</t></abstract>
    <note>
      <name>Corrections</name>
      <t><eref target="https://github.com/irl-commons/srtla2/issues"/></t>
    </note>
  </front>
  <middle>
    <section anchor="programs">
      <name>Programs</name>
      <t anchor="speed">One (C) is faster than Two.</t>
      <table anchor="speed-table">
        <name>Speed</name>
        <thead><tr><th>Speed</th><th>Programs</th></tr></thead>
        <tbody><tr><td>slow</td><td>Two</td></tr></tbody>
      </table>
      <table anchor="separate"><name>Separate</name></table>
      <table anchor="derived"><name>Derived</name></table>
      <table anchor="launcher"><name>Launchers</name></table>
      <table anchor="without-source"><name>Without source</name></table>
      <table anchor="receiver-limits"><name>Limits</name></table>
      <table anchor="receiver-answers"><name>Answers</name></table>
      <table anchor="sender-behavior"><name>Senders</name></table>
      <table anchor="families"><name>Families</name></table>
      <table anchor="library-versions"><name>Libraries</name></table>
      <table anchor="library-behavior"><name>Behavior</name></table>
      <table anchor="library-uses"><name>Uses</name></table>
    </section>
    <section anchor="builds">
      <name>Builds</name>
      <ul anchor="build-notes"/>
    </section>
    <section anchor="differences">
      <name>Differences</name>
      <t>The differences.</t>
    </section>
  </middle>
  <back/>
</rfc>
`;

const RESULT = { program: "one", role: "receiver", commit: COMMIT, date: "2026-01-30", runs: 3 };

export const SPEC = "a".repeat(64);

export const RESULTS = {
  tests: { repository: "https://example.org/tests", commit: COMMIT, spec: SPEC },
  results: [
    { ...RESULT, rule: "FMT-01", verdict: "fail" },
    { ...RESULT, rule: "FMT-03", verdict: "inconclusive" },
    { ...RESULT, program: "two", commit: "1".repeat(40), rule: "FMT-01", verdict: "pass" },
    { ...RESULT, program: "two", role: "sender", rule: "FMT-03", verdict: "pass" },
  ],
};
