import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const host = process.env.HOST || "http://localhost:19348";
const out = process.env.HOST ? "work/published" : "work/preview";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [country, lang, width, rising] of [
    ["brazil", "en", 1360, true],
    ["cuba", "en", 1360, false],
    ["brazil", "pt-br", 375, true],
    ["cuba", "pt-br", 320, false],
    ["united-states", "pt-br", 320, true],
    ["south-korea", "en", 375, true],
    ["denmark", "en", 1360, true],
  ]) {
    const page = await browser.newPage({
      locale: lang === "en" ? "en-US" : "pt-BR",
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
    });
    page.setDefaultTimeout(7500);
    await page.goto(
      host + (lang === "en" ? "" : "/pt-br") + "/countries/" + country,
    );
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const screen = async (tag) => {
      const block = page.locator(".leak");
      await block.screenshot({
        path: out + "/loss-" + country + "-" + width + tag + ".png",
      });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    };
    await screen("");
    const rows = page.locator(".leak button.quote");
    assert.equal(await rows.count(), 2);
    // Both years use one rate, so the change follows GDP and carries no color.
    const color = "rgb(161, 167, 176)";
    const getColor = (node) =>
      node.evaluate((el) => getComputedStyle(el).color);
    for (const [i, row] of (await rows.all()).entries()) {
      const cells = row.locator(":scope > span");
      if (country === "denmark" && i === 0) {
        assert.doesNotMatch(await cells.nth(1).innerText(), /−/);
        assert.equal(await cells.last().innerText(), "—");
        continue;
      }
      assert.equal(await getColor(row.locator(".spark")), color);
      assert.equal(await getColor(cells.last()), color);
      assert.ok(
        (await cells.last().innerText()).startsWith(rising ? "▲" : "▼"),
      );
      assert.match(await cells.nth(1).innerText(), /^−/);
      assert.match(await cells.nth(2).textContent(), /^−/);
      assert.doesNotMatch(await cells.nth(3).textContent(), /−/);
    }
    if (width === 1360 && country !== "denmark") {
      assert.equal(
        await getColor(page.locator(".board button.quote .spark").first()),
        rising ? "rgb(73, 217, 163)" : "rgb(252, 113, 119)",
      );
    }
    await rows.last().click();
    await page.waitForTimeout(160);
    await screen("-expanded");
    const values = await page.locator(".loss-values b").allInnerTexts();
    assert.ok(
      values.slice(1).every((v) => v.startsWith("−")),
      values.join(" / "),
    );
    assert.match(
      await page.locator(".loss-note").innerText(),
      lang === "en" ? /follows nominal GDP/ : /acompanha o PIB nominal/,
    );
    await page.locator(".leak input").fill("0");
    assert.doesNotMatch(await rows.last().innerText(), /−/);
    assert.doesNotMatch(await page.locator(".loss-values").innerText(), /−/);
    await page.close();
  }
  console.log(
    "Loss amounts, colors, neutral zeroes, expanded rows and collection colors passed at",
    host,
  );
} finally {
  await browser.close();
}
