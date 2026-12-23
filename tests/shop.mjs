import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: process.env.NO_GL ? ["--disable-webgl"] : ["--enable-gpu"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await p.goto("http://localhost:5173/");
await p.waitForSelector(".poster", { state: "detached" });
await p.waitForSelector(process.env.NO_GL ? ".flat" : "canvas");
const toggle = p.locator(".developer button");
assert.equal(await toggle.getAttribute("aria-expanded"), "true");
await toggle.click();
assert.equal(await p.locator(".developer a:visible").count(), 0);
await toggle.press("Enter");
assert.equal(await p.locator(".developer a:visible").count(), 3);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).click({ timeout: 12000 });
const check = async (text) => {
  await p.waitForFunction((x) => document.body.innerText.includes(x), text, {
    timeout: 12000,
  });
};
await check("$8.80");
await p.evaluate(() => {
  for (let i = 0; i < 3; i++)
    document.querySelector('[aria-label^="Add Patty"]').click();
});
await click("Undo");
await check("$11.30");
await click("Layers (9)");
await click("Move Cheese up");
await p.waitForFunction(() =>
  [...document.querySelectorAll(".layer span")]
    .map((x) => x.innerText)
    .join(",")
    .includes("Cheese,Bacon"),
);
await click("Remove Bacon");
await click("Done");
await check("$9.80");
assert.equal(await p.locator(".details strong").innerText(), "$9.80");
await click("Wrap it");
await click("Increase quantity");
await check("$19.60");
await click("Edit");
await click("Add Cheese $0.75");
await check("$10.55");
await click("Update bag");
await check("$21.10");
assert.equal(await p.locator(".item").count(), 1);
await click("Review");
await click("Finish demo");
await check("Demo complete");
await click("Close");
await click("Build from scratch");
await check("$2.00");
await click("Custom Stack");
await click("House Stack · $8.80");
await check("$8.80");
console.log("shop passed", errors);
assert.deepEqual(errors, []);
await b.close();
