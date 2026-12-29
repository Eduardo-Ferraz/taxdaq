import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = process.env.HOST || "http://localhost:19348",
  out = "work/" + (process.env.HOST ? "live" : "review");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage({
  locale: "en-US",
  viewport: { width: 1360, height: 950 },
});
p.setDefaultTimeout(5000);
let errors = [];
p.on("pageerror", (err) => errors.push(String(err)));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
const choose = async (index, value) => {
  const trigger = p.locator("main .select-trigger").nth(index);
  await trigger.click();
  await p.locator('[role="option"][data-value="' + value + '"]').click();
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
};
const go = async (path) => {
  const r = await p.goto(root + path);
  assert.ok(r.ok(), path);
  await p.waitForSelector("h1");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(200);
};
const click = (t) =>
  p.getByRole("button", { name: t, exact: true }).first().click();
const shot = async (n) => {
  await p.waitForTimeout(140);
  await p.screenshot({ path: out + "/" + n + ".png" });
  const x = await p.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert.ok(x <= 1, n + " overflow " + x);
};
try {
  await go("/countries/india");
  await p.locator("nav").getByText("My Taxes").click();
  await p
    .getByText("Personal calculator unavailable.", { exact: false })
    .waitFor();
  assert.match(await p.locator(".tax-days").innerText(), /UNU-WIDER/);
  await p.locator("nav").getByText("Clock").click();
  await p.locator("#collections + #spending .quotes").waitFor();
  await go("/spending?country=IN");
  await p.locator(".efficiency-ratio").waitFor();
  assert.match(await p.locator("header .picker").innerText(), /India/);
  await go("/sitemap");
  await p.getByRole("searchbox").fill("Brazil");
  assert.equal(await p.locator(".directory a").count(), 5);
  await go("/public-outcomes?country=US");
  assert.equal(await p.locator("h1").innerText(), "Public Outcomes");
  assert.equal(await p.title(), "Public Outcomes | TAXDAQ");
  const request = p.locator(".prag textarea");
  assert.match(await request.inputValue(), /^Program: Medicaid\n/);
  await p.getByRole("button", { name: /^Education/ }).click();
  await click("Ask for the records on education");
  assert.match(await request.inputValue(), /^Program: Federal Pell Grants\n/);
  assert.match(
    await p.locator(".prag-steps").innerText(),
    /Department of Education/,
  );
  await p.getByLabel("Or name another program").fill("Head Start");
  assert.match(await request.inputValue(), /^Program: Head Start\n/);
  await shot("public-outcomes");
  await go("/countries/united-states");
  const quote = p.locator(".marquee a").first();
  const box = await quote.boundingBox();
  await p.mouse.move(Math.max(18, box.x + box.width - 22), box.y + 18);
  const tip = p.getByRole("tooltip");
  await tip.waitFor();
  const referenceYear = await p
    .locator("#initial")
    .evaluate((el) => JSON.parse(el.textContent).clocks.US.year);
  assert.ok(
    (await tip.innerText()).includes(String(referenceYear)) &&
      (await tip.innerText()).includes(String(referenceYear - 1)),
  );
  await shot("ticker-tip");
  await p.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await p.mouse.move(2, 450);
  await click("Discover the inscription");
  await p.waitForTimeout(700);
  await shot("reverse");
  await click("Discover the inscription");
  await p.waitForTimeout(700);
  const digits = () => p.locator(".digits").textContent();
  let before = await digits();
  await shot("clock");
  assert.notEqual(before, await digits());
  await click("This year");
  await shot("year");
  assert.deepEqual(await p.locator(".hero .switch button").allInnerTexts(), [
    "Today",
    "This year",
    "Since opening",
    "Per capita",
  ]);
  const totalYTD = Number((await digits()).replace(/[^0-9.]/g, ""));
  const pop = await p
    .locator("#initial")
    .evaluate((el) => JSON.parse(el.textContent).clocks.US.population);
  await click("Per capita");
  await shot("capita");
  assert.equal(
    await p.locator("h1").innerText(),
    "Taxes per resident year-to-date",
  );
  const perPerson = Number((await digits()).replace(/[^0-9.]/g, ""));
  assert.ok(Math.abs(totalYTD / pop - perPerson) < 0.02);
  await click("Since opening");
  await click("Today");
  await p.locator(".live").click();
  await p.waitForURL("**/sources?country=US#clock");
  await p.locator(".source-figures").waitFor();
  await go("/countries/united-states");
  await click("By government");
  await click("YTD");
  await p.locator("button.quote").first().click();
  await p.locator(".expand").waitFor();
  await click("Treasury deposits");
  await click("30D");
  await click("Departments");
  await click("7W");
  await p.locator("#collections").scrollIntoViewIfNeeded();
  await shot("deposits");
  await click("24H");
  await click("Tax lines");
  await p.locator("header .picker").click();
  await p.locator("dialog[open] input").fill("Mexico");
  await click("Mexico");
  await p.waitForURL("**/countries/mexico");
  await shot("mexico");
  await go("/my-taxes/brazil");
  await p.locator(".inputs input[inputmode=decimal]").first().fill("72000");
  assert.equal(await p.locator(".calendar i").count(), 365);
  await shot("taxes");
  await go("/hidden-tax/canada");
  for (let f of [
    "Gasoline",
    "Electricity",
    "Groceries",
    "Cars",
    "Smartphones",
    "Airline tickets",
    "Housing",
  ])
    await choose(0, f);
  await shot("product");
  await go("/spending/mexico");
  await click("Annual totals");
  await shot("spending");
  await go("/history/canada");
  await click("Temporary Taxes That Became Permanent");
  await shot("history");
  await go("/countries?country=US");
  await p
    .locator(".map path")
    .filter({ hasText: "Canada" })
    .first()
    .dispatchEvent("click");
  await choose(0, "corp");
  const names = await p.locator("th .picker").allTextContents();
  assert.notEqual(names[0], names[1]);
  await shot("map");
  await go("/correlation?country=BR");
  await choose(1, "life");
  await choose(2, "2010");
  await p.locator(".dot").first().click();
  await shot("correlation");
  await go("/efficiency?country=CA");
  await p.locator("input[type=range]").first().press("End");
  await shot("peers");
  await go("/salary?country=US");
  const stateTax = p
    .locator("#salary-inputs .sal-row")
    .filter({ hasText: /^State income tax/ });
  assert.equal(await stateTax.count(), 1);
  const payrollState = stateTax.getByRole("combobox", {
    name: "US payroll state",
  });
  assert.equal(await payrollState.inputValue(), "TX");
  assert.equal(await stateTax.locator("b").innerText(), "$0.00");
  assert.match(
    await stateTax.evaluate((el) => el.previousElementSibling.innerText),
    /Federal income tax/,
  );
  assert.match(
    await stateTax.evaluate(
      (el) => el.parentElement.previousElementSibling.innerText,
    ),
    /Average gross pay/,
  );
  await payrollState.selectOption("NY");
  assert.equal(await stateTax.locator("b").innerText(), "− $69.05");
  assert.match(await p.locator(".sal-cost").first().innerText(), /2,431\.93/);
  assert.match(
    await p
      .locator(".sal-row")
      .filter({ hasText: "Average monthly net pay" })
      .first()
      .innerText(),
    /1,867\.32/,
  );
  const grossPay = p.locator(".sal-gross input").first();
  await grossPay.fill("5500");
  await grossPay.blur();
  await payrollState.selectOption("CA");
  assert.equal(await stateTax.locator("b").innerText(), "− $162.09");
  assert.equal(await grossPay.inputValue(), "5,500.00");
  await p.locator(".start-comparison").click();
  assert.equal(await payrollState.inputValue(), "CA");
  assert.equal(new URL(p.url()).searchParams.get("state"), "CA");
  assert.match(await p.locator(".net-chart").innerText(), /79\.15%/);
  await go("/debt?country=US");
  assert.match(await p.locator(".nd-readable").innerText(), /trillion/);
  const chart = p.locator("#nd-chart");
  const expanded = p.locator(
    '.nd [aria-controls="nd-chart"][aria-expanded="true"]',
  );
  assert.equal(await chart.count(), 0);
  assert.equal(await expanded.count(), 0);
  for (const id of ["ratio", "rate", "inflation", "reserves", "fx"]) {
    const action = p.locator("#" + id + " .nd-chart-action");
    assert.equal(await action.innerText(), "View chart");
    await action.click();
    assert.equal(await action.innerText(), "Close chart");
    assert.equal(await expanded.count(), 1);
    assert.equal(await expanded.getAttribute("id"), id);
    assert.equal(await chart.count(), 1);
    const layout = await chart.evaluate((element) => {
      const plot = element.getBoundingClientRect();
      const insights = element.nextElementSibling.getBoundingClientRect();
      return {
        fullWidth:
          plot.width === element.parentElement.getBoundingClientRect().width,
        stacked: insights.top >= plot.bottom,
      };
    });
    assert.deepEqual(layout, { fullWidth: true, stacked: true });
  }
  await p.locator("#fx .nd-chart-action").click();
  assert.equal(
    await p.locator("#fx .nd-chart-action").innerText(),
    "View chart",
  );
  assert.equal(await chart.count(), 0);
  assert.equal(new URL(p.url()).hash, "");
  await go("/debt?country=BR#rate");
  await chart.waitFor();
  await chart.getByRole("button", { name: "Close chart" }).click();
  assert.equal(await chart.count(), 0);
  assert.equal(await p.locator(":focus").getAttribute("id"), "rate");
  await go("/sources");
  await shot("sources");
  await p.setViewportSize({ width: 375, height: 820 });
  for (let [n, path] of Object.entries({
    mobile: "/countries/brazil",
    long: "/countries/indonesia",
    personal: "/my-taxes/united-states",
    phones: "/hidden-tax/brazil",
    world: "/countries",
    scatter: "/correlation",
    smallPeers: "/efficiency",
  })) {
    await go(path);
    await shot(n);
  }
  await go("/countries/brazil");
  const spending = p.locator("#spending");
  assert.equal(
    await spending
      .locator(".spend-total, .spend-value, .spend-links button")
      .count(),
    0,
  );
  const spendRow = spending.locator("button.quote").first();
  const labels = await spending
    .locator(".quote.labels > span")
    .allTextContents();
  assert.deepEqual(labels.slice(1), [
    "Today · Est.",
    "Per second",
    "Share",
    "Annual trend",
    "YTD change",
  ]);
  assert.equal(await spendRow.locator(".spark").count(), 1);
  const amountColors = (row) =>
    row.evaluate((el) =>
      [el.children[1], el.children[2]].map(
        (cell) => getComputedStyle(cell).color,
      ),
    );
  assert.deepEqual(
    await amountColors(spendRow),
    await amountColors(p.locator("#collections button.quote").first()),
  );
  for (const selector of [".spark", ":scope > span:last-child"]) {
    assert.equal(
      await spendRow
        .locator(selector)
        .evaluate((el) => getComputedStyle(el).color),
      "rgb(234, 190, 121)",
    );
  }
  assert.doesNotMatch(await spendRow.innerText(), /≈/);
  const growth = await spendRow.locator(":scope > span").last().innerText();
  for (const id of ["#collections", "#spending"]) {
    const controls = p.locator(id + " .sub .switch");
    assert.deepEqual(await controls.locator("button").allTextContents(), [
      "Today",
      "24h",
      "30D",
      "YTD",
    ]);
    for (const period of ["24h", "30D", "YTD"]) {
      await controls.getByRole("button", { name: period, exact: true }).click();
      assert.equal(
        await p
          .locator(id + " .quotes .labels > span")
          .nth(1)
          .innerText(),
        period + " · Est.",
      );
      assert.doesNotMatch(await p.locator(id).innerText(), /NaN|Infinity/);
    }
  }
  assert.equal(
    await spendRow.locator(":scope > span").last().innerText(),
    growth,
  );
  await spendRow.click();
  await spending.locator(".expand").waitFor();
  await spendRow.click();
  await spending.getByText("Others", { exact: true }).waitFor();
  for (const label of ["Health", "Education", "Defense"])
    await spending.getByText(label, { exact: true }).waitFor();
  await spending.getByRole("button", { name: "By type" }).click();
  await spending.getByText("Public employee pay & benefits").waitFor();
  await spending.getByRole("button", { name: "By purpose" }).click();
  await spending.getByText("Defense", { exact: true }).waitFor();
  await click("This year");
  await shot("yearSmall");
  await click("Toggle navigation");
  await shot("menu");
  assert.deepEqual(errors, []);
  console.log("Interactive review passed:", root);
} finally {
  console.log(errors.slice(0, 6));
  await browser.close();
}
