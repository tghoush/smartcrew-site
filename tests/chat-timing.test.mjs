import test from "node:test";
import assert from "node:assert/strict";
import { responseDelayMs } from "../src/lib/chat-timing.ts";
import { readFileSync } from "node:fs";

const stringsSource = readFileSync(new URL("../src/lib/strings.ts", import.meta.url), "utf8");
const chatSource = readFileSync(new URL("../src/components/mc/Hermes.tsx", import.meta.url), "utf8");
const leadRouteSource = readFileSync(new URL("../src/app/api/lead/route.ts", import.meta.url), "utf8");

test("response delay is always between one and two seconds", () => {
  assert.equal(responseDelayMs(0), 1000);
  assert.equal(responseDelayMs(0.5), 1500);
  assert.equal(responseDelayMs(0.999), 1999);
  assert.equal(responseDelayMs(1), 2000);
});

test("initial greetings explicitly welcome visitors to SmartCrew", () => {
  assert.match(stringsSource, /chatGreeting: "أهلاً وسهلاً في سمارت كرو/);
  assert.match(stringsSource, /chatGreeting: "Welcome to SmartCrew/);
});

test("public chatbot uses the conventional SmartCrew Assistant name", () => {
  assert.match(stringsSource, /hermesName: "مساعد سمارت كرو"/);
  assert.match(stringsSource, /hermesName: "SmartCrew Assistant"/);
  assert.doesNotMatch(stringsSource, /hermesName: "هيرميس"|hermesName: "Hermes"/);
  assert.match(leadRouteSource, /ليد جديد من مساعد سمارت كرو/);
  assert.doesNotMatch(leadRouteSource, /ليد جديد من هيرميس/);
});

test("conversation persists for the browser tab session, not permanently on the device", () => {
  assert.match(chatSource, /sessionStorage\.getItem\("sc-smartcrew-assistant-conversation"\)/);
  assert.match(chatSource, /sessionStorage\.setItem\("sc-smartcrew-assistant-conversation"/);
  assert.doesNotMatch(chatSource, /localStorage\.(getItem|setItem)\("sc-hermes-conversation"/);
});
