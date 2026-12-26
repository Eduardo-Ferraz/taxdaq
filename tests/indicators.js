import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const host = process.env.HOST || "http://localhost:19348",
  out = process.env.HOST ? "work/published" : "work/preview";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage();
const errors = [];
p.setDefaultTimeout(7500);
p.on("pageerror", (err) => errors.push(String(err)));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
const shot = async (k, selector) => {
  if (selector)
    await p
      .locator(selector)
      .first()
      .evaluate((e) => e.scrollIntoView({ block: "start" }));
  await p.waitForTimeout(140);
  await p.screenshot({ path: out + "/" + k + ".png" });
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    errors.push(k + " overflow");
};
try {
  for (const [width, path, k] of [
    [1380, "/countries/brazil", "br"],
    [375, "/pt-br/countries/brazil", "pt"],
    [320, "/pt-br/countries/united-states", "mini"],
    [1280, "/countries/united-states", "usa"],
    [1100, "/countries/india", "india"],
    [1150, "/countries/niue", "niue"],
  ]) {
    await p.setViewportSize({ width, height: width > 900 ? 1020 : 835 });
    await p.goto(host + path);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(250);
    await shot(k, "section.insights");
    if (k === "br" || k === "pt") {
      assert.match(await p.locator(".counter").innerText(), /R\$/);
      assert.match(await p.locator(".trend").first().innerText(), /40[,.]60/);
      await p.locator(".insights .switch button").last().click();
      assert.match(await p.locator(".trend").first().innerText(), /42[,.]31/);
      const trend = p.locator(".trend svg").first();
      await trend.focus();
      await p.keyboard.press("ArrowLeft");
      assert.equal(await trend.getAttribute("aria-valuenow"), "2023");
      await shot(k + "history", "section.insights.insight-grid");
      await p.locator(".scenario summary").click();
      const input = p.locator(".scenario input");
      await input.fill("-3");
      assert.equal(await p.locator(".scenario output").count(), 0);
      await input.fill("1,5");
      assert.match(await p.locator(".scenario output").innerText(), /R\$/);
      await shot(k + "leak", ".insights:has(+.scenario)");
      await p.locator(".gdp").click();
      assert.match(await p.locator(".macro-info").innerText(), /IBGE/);
      await shot(k + "macro", ".hero");
    }
  }
  await p.setViewportSize({ width: 1320, height: 1000 });
  await p.goto(host + "/countries?country=US");
  for (const opt of ["workerDays", "gdpDays", "effort", "cpi"]) {
    await p.locator(".controls .select-trigger").first().click();
    await p.locator('[data-value="' + opt + '"]').click();
    assert.ok((await p.locator(".rank button").count()) > 30);
    await shot(opt, ".controls");
  }
  assert.deepEqual(errors, []);
  console.log("Tax days, HDI, CPI, scenarios and GDP passed", host);
} finally {
  console.log(errors.slice(0, 4));
  await browser.close();
}
