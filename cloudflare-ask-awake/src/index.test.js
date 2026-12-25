import assert from "node:assert/strict";
import test from "node:test";
import { visit } from "./index.js";

const noPause = async () => {};

test("one good visit is enough", async () => {
  let calls = 0;
  assert.match(await visit(async () => { calls += 1; return new Response("ok"); }, noPause), /200, try 1/);
  assert.equal(calls, 1);
});

test("a refused visit is tried again", async () => {
  const replies = [429, 503, 200];
  assert.match(await visit(async () => new Response("", { status: replies.shift() }), noPause), /try 3/);
});

test("three failures mark the run as failed", async () => {
  await assert.rejects(visit(async () => new Response("", { status: 429 }), noPause), /status 429/);
  await assert.rejects(visit(async () => { throw new Error("timed out"); }, noPause), /timed out/);
});
