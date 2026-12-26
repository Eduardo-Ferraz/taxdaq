import { daily, compile, treasury } from "../src/feed.js";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const read = (k) => fs.readFileSync("work/" + k, "utf8");
if (!fs.existsSync("work/fed10000"))
  execFileSync("curl", ["-fsSL", treasury, "-o", "work/fed10000"]);
const clocks = compile(read("amounts"), read("levels"), read("ratios")),
  d = daily(JSON.parse(read("fed10000")));
console.log(
  Object.keys(clocks).length,
  Object.values(clocks).filter((x) => x.categories.length).length,
  d[0],
);
for (let [k, obj] of Object.entries({ clocks, daily: d }))
  fs.writeFileSync("data/" + k + ".json", JSON.stringify(obj));

const { fetchGDP, fetchCounter } = await import("../src/current.js");
const gdp = await fetchGDP(clocks, {});
fs.writeFileSync("data/gdp.json", JSON.stringify(gdp));
fs.writeFileSync(
  "data/impostometro.json",
  JSON.stringify(await fetchCounter()),
);
