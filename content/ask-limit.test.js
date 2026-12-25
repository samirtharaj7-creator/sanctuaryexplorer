import assert from "node:assert/strict";
import test from "node:test";
import { askLimitMessage, createAskLimit, QUESTIONS_PER_DAY } from "./ask-limit.js";

function device(date = new Date(2026, 11, 25, 9)) {
  const d = { text: "", date };
  d.open = () => createAskLimit({ read: () => d.text, write: text => { d.text = text; }, now: () => d.date });
  return d;
}

test("a device gets five questions a day, even after closing and reopening", () => {
  assert.equal(QUESTIONS_PER_DAY, 5);
  assert.match(askLimitMessage, /5 questions for today/);
  const phone = device();
  for (let i = 0; i < 5; i++) assert.equal(phone.open().take(), true);
  assert.equal(phone.open().take(), false);
  assert.equal(device().open().take(), true, "another device has its own five");
});

test("the count starts again at midnight on the device", () => {
  const phone = device(new Date(2026, 11, 31, 23, 59));
  const limit = phone.open();
  for (let i = 0; i < 5; i++) limit.take();
  assert.equal(limit.take(), false);
  phone.date = new Date(2027, 0, 1, 0, 0);
  assert.equal(limit.take(), true);
});

test("a question that got no answer is given back", () => {
  const phone = device();
  const limit = phone.open();
  for (let i = 0; i < 5; i++) limit.take();
  limit.giveBack();
  assert.equal(limit.take(), true);
  assert.equal(limit.take(), false);
  // asked before midnight, failed after: nothing to give back on the new day
  phone.date = new Date(2026, 11, 26);
  limit.giveBack();
  for (let i = 0; i < 5; i++) assert.equal(limit.take(), true);
  assert.equal(limit.take(), false);
});

test("damaged or blocked storage never stops Ask, and the limit still holds", () => {
  const phone = device();
  phone.text = "nonsense";
  assert.equal(phone.open().take(), true);
  const blocked = () => { throw new Error("blocked"); };
  const limit = createAskLimit({ read: blocked, write: blocked });
  for (let i = 0; i < 5; i++) assert.equal(limit.take(), true);
  assert.equal(limit.take(), false);
});
