import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const host = process.env.HOST || "http://localhost:19348",
  out = process.env.HOST ? "work/ptlive" : "work/pt";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: process.env.TAXDAQ_IP
    ? ["--host-resolver-rules=MAP taxdaq.org " + process.env.TAXDAQ_IP]
    : [],
});
const p = await browser.newPage({
  locale: "pt-BR",
  viewport: { width: 1440, height: 1000 },
});
const errors = [];
p.setDefaultTimeout(7500);
p.on("pageerror", (err) => errors.push(String(err)));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
const choose = async (index, value) => {
  const trigger = p.locator("main .select-trigger").nth(index);
  await trigger.click();
  await p.locator('[role="option"][data-value="' + value + '"]').click();
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
};
const go = async (path) => {
  const r = await p.goto(host + path);
  assert.ok(r.ok(), path);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
};
const shot = async (n) => {
  await p.waitForTimeout(160);
  await p.screenshot({ path: out + "/" + n + ".png" });
  const excess = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  if (excess > 1) errors.push([n, "overflow", excess]);
};
const click = (label) =>
  p.getByRole("button", { name: label, exact: true }).first().click();
const lang = async (l) => {
  const control = p.locator("button.language");
  const current = await p.locator("html").getAttribute("lang");
  assert.equal(await control.innerText(), current.toUpperCase());
  await control.click();
  const options = p.locator(".language-select [role=option]");
  assert.deepEqual(await options.allInnerTexts(), [
    "English",
    "Português (Brasil)",
  ]);
  assert.equal(
    await p
      .locator(".language-select [aria-selected=true]")
      .getAttribute("data-value"),
    current,
  );
  await p.locator('.language-select [data-value="' + l + '"]').click();
  assert.equal(await control.innerText(), l.toUpperCase());
  assert.equal(await options.count(), 0);
  await p.waitForSelector('html[lang="' + l + '"]');
  assert.equal(
    await p.locator("link[rel=canonical]").getAttribute("href"),
    "https://taxdaq.org" + new URL(p.url()).pathname,
  );
};
try {
  await go("/?country=BR");
  assert.equal(p.url(), host + "/pt-br?country=BR");
  assert.equal(await p.locator("header .picker").innerText(), "Brasil");
  assert.match(await p.locator(".digits").textContent(), /R\$.*,[0-9]{2}/);
  assert.match(await p.locator("#collections").innerText(), /Bens e serviços/);
  assert.match(
    await p.locator(".gdp").innerText(),
    /^Tributos no ano ≈ \d+,\d{2}% do PIB$/,
  );
  assert.doesNotMatch(await p.locator("main").innerText(), /Impostômetro/);
  await shot("brazil");
  const trigger = p.locator("button.language");
  await trigger.click();
  await shot("language-open");
  await p.keyboard.press("Escape");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await trigger.click();
  await p.locator("#collections h2").click();
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  await click("Por esfera");
  await click("No ano");
  await lang("en");
  await p.reload();
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  assert.equal(await p.locator("header .picker").innerText(), "Brazil");
  await lang("pt-BR");
  await p.locator("header .picker").click();
  await p.locator("dialog[open] input").fill("canada");
  await p.locator("dialog[open] input").press("Enter");
  await p.waitForURL("**/pt-br/countries/canada");
  await go("/my-taxes/brazil");
  const income = p.locator(".inputs input").first();
  await income.fill("105.000,25");
  await income.blur();
  assert.equal(await income.inputValue(), "105.000,25");
  await lang("en");
  assert.equal(await income.inputValue(), "105,000.25");
  await lang("pt-BR");
  await shot("personal");
  await go("/pt-br/hidden-tax/brazil");
  await p.locator("main input[inputmode=decimal]").first().fill("6,95");
  await shot("products");
  await go("/pt-br/sitemap");
  await p.getByRole("searchbox").fill("mexico");
  assert.equal(await p.locator(".directory a").count(), 5);
  await go("/pt-br/public-outcomes?country=BR");
  assert.equal(await p.locator("h1").innerText(), "Resultados do gasto público");
  assert.equal(await p.title(), "Resultados do gasto público | TAXDAQ");
  await choose(0, "Education");
  const request = p.locator(".prag textarea");
  const letter = await request.inputValue();
  assert.match(letter, /^Programa: .+\n\nCom base na Lei nº 12\.527/);
  // The request keeps the language of the government that answers it.
  await lang("en");
  assert.equal(await request.inputValue(), letter);
  await lang("pt-BR");
  await shot("public-outcomes");
  await go("/pt-br/countries?country=BR");
  await choose(0, "capita");
  assert.match(await p.locator(".rank").innerText(), /US\$/);
  await shot("ranking");
  await go("/pt-br/correlation?country=BR");
  await choose(1, "life");
  await shot("correlation");
  await go("/pt-br/efficiency?country=BR");
  await shot("efficiency");
  await p.setViewportSize({ width: 375, height: 852 });
  await go("/pt-br/countries/brazil");
  await shot("mobile");
  await click("Por habitante");
  await shot("capita");
  assert.equal(
    await p.locator("h1").innerText(),
    "Tributos por habitante no ano",
  );
  await trigger.press("Enter");
  await shot("mobile-language");
  await trigger.press("ArrowUp");
  await trigger.press("Enter");
  assert.equal(await trigger.innerText(), "EN");
  await lang("pt-BR");
  await click("Descobrir a inscrição");
  await p.waitForTimeout(700);
  await shot("coin");
  await click("Descobrir a inscrição");
  await p.waitForTimeout(700);
  await click("Por esfera");
  await p.locator("#collections").scrollIntoViewIfNeeded();
  await shot("levels");
  await go("/pt-br/countries/united-states");
  await click("Depósitos do Tesouro");
  await click("Departamentos");
  await click("7 sem");
  await p.locator("#collections").scrollIntoViewIfNeeded();
  await shot("treasury");
  for (const path of [
    "spending/brazil",
    "history/canada",
    "history/temporary-taxes-that-became-permanent",
    "hidden-tax/mexico",
    "my-taxes/brazil",
    "sources",
    "countries",
    "correlation",
    "efficiency",
  ]) {
    await go("/pt-br/" + path);
    await shot(path.replace("/", "-"));
  }
  await go("/pt-br/public-outcomes?country=BR");
  await shot("public-outcomes-mobile");
  assert.deepEqual(errors, []);
  console.log("Portuguese review passed", host);
} finally {
  await browser.close();
}
