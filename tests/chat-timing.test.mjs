import test from "node:test";
import assert from "node:assert/strict";
import { responseDelayMs } from "../src/lib/chat-timing.ts";
import { isInternationalWhatsApp } from "../src/lib/validation.ts";
import { readFileSync } from "node:fs";

const stringsSource = readFileSync(new URL("../src/lib/strings.ts", import.meta.url), "utf8");
const chatSource = readFileSync(new URL("../src/components/mc/Hermes.tsx", import.meta.url), "utf8");
const leadRouteSource = readFileSync(new URL("../src/app/api/lead/route.ts", import.meta.url), "utf8");
const globalCssSource = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");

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
  assert.match(chatSource, /sessionStorage\.getItem\(/);
  assert.match(chatSource, /sessionStorage\.setItem\(/);
  assert.doesNotMatch(chatSource, /localStorage\./);
});

test("WhatsApp must carry an explicit international prefix", () => {
  assert.equal(isInternationalWhatsApp("+962 79 590 6347"), true);
  assert.equal(isInternationalWhatsApp("00962 79 590 6347"), true);
  assert.equal(isInternationalWhatsApp("0795906347"), false);
  assert.equal(isInternationalWhatsApp("962795906347"), false);
});

test("form uses the expanded shared qualification order and budget choices", () => {
  const keys = [
    "name", "whatsapp", "email", "company", "industry", "teamSize",
    "painTask", "focus", "customerManagement", "aiUsage", "readiness",
    "budget", "decisionRole",
  ];
  for (const langStart of [stringsSource.indexOf("ar: {"), stringsSource.indexOf("en: {")]) {
    let cursor = langStart;
    for (const key of keys) {
      const next = stringsSource.indexOf(`key: "${key}"`, cursor);
      assert.ok(next > cursor, `${key} is missing or out of order`);
      cursor = next;
    }
  }
  assert.match(stringsSource, /5,000–15,000 دولار/);
  assert.match(stringsSource, /15,000–35,000 دولار/);
  assert.match(stringsSource, /مقاولات/);
});

test("lead endpoint validates and transports every qualification field", () => {
  for (const key of [
    "industry", "painTask", "customerManagement", "aiUsage", "readiness", "budget", "decisionRole",
  ]) {
    assert.match(leadRouteSource, new RegExp(`body\\.${key}`));
  }
  assert.match(leadRouteSource, /isInternationalWhatsApp\(lead\.whatsapp\)/);
  assert.match(leadRouteSource, /lead\.budget/);
});

test("mobile chat uses an opaque visual viewport and keeps the latest message visible", () => {
  assert.match(globalCssSource, /\.hermes\s*\{[\s\S]*background:#000/);
  assert.match(globalCssSource, /height:var\(--hermes-vv-height,100dvh\)/);
  assert.doesNotMatch(globalCssSource, /\.hermes\s*\{[\s\S]{0,300}backdrop-filter/);
  assert.match(chatSource, /window\.visualViewport/);
  assert.match(chatSource, /--hermes-vv-height/);
  assert.match(chatSource, /--hermes-vv-top/);
  assert.match(chatSource, /scrollTop\s*=\s*el\.scrollHeight/);
  assert.match(chatSource, /useScrollLock\(open\)/);
});
