import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { askLocalBrain } from "../brain-unified-adapter.mjs";

test("QuantaPhi calls local Python, isolates follow-ups, and fails closed", async t => {
  const home = mkdtempSync(join(tmpdir(), "local-brain-"));
  const old = process.env.HOME;
  process.env.HOME = home;
  t.after(() => {
    if (old === undefined) delete process.env.HOME;
    else process.env.HOME = old;
    rmSync(home, { recursive: true, force: true });
  });
  assert.equal((await askLocalBrain("What is Indigo Sound?")).status, "unavailable");
  await assert.rejects(askLocalBrain(null), /Invalid/);
  const lab = join(home, "omni-index-lab");
  mkdirSync(lab);
  const put = (name, body) => writeFileSync(join(lab, name + ".py"), body);
  put("bubbles_unified", "# NATURAL_RECALL_V1");
  put("natural_recall", "def answer(q): return None");
  put("answer_constructor", "def construct(q): return dict(evidence=[])");
  put("purpose_indexxer", "def terms(q): return q.casefold().split()");
  put("document_recall", "def recall(q,limit): return [dict(content='Indigo Sound has 86 records.')]");
  const first = await askLocalBrain("Tell me about Indigo Sound");
  assert.equal(first.topic, "Indigo Sound");
  const q = "How many records does it have?";
  const [second, separate] = await Promise.all([askLocalBrain(q, first.topic), askLocalBrain(q)]);
  assert.equal(second.status, "library_based_unverified");
  assert.match(second.reply, /86 records/);
  assert.equal(separate.status, "clarify");
  assert.equal((await askLocalBrain("/exit")).status, "invalid_input");
});

test("explicit Indexxer runs offline and preserves evidence status", async () => {
  const { askIndexxer } = await import("../brain-unified-adapter.mjs");
  const item = await askIndexxer("Calculate 6 * 7");
  assert.equal(item.reply, "42");
  assert.equal(item.status, "calculated");
  assert.equal(item.evidence, 0);
  await assert.rejects(askIndexxer(""), /Invalid/);
});


test("Bubbles answers through Indexxer without builder privileges", async () => {
  assert.equal((await askLocalBrain("What is 15 percent of 80?")).reply, "12");
  assert.equal((await askLocalBrain("Build a calculator")).status, "needs_spec");
});
