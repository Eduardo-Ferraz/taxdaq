import { writeFileSync } from "node:fs";
import { fetchSpending } from "../src/spending-feed.js";
const feed = await fetchSpending();
if (Object.values(feed).filter((row) => row.mix).length < 50)
  throw Error("Incomplete spending shares");
writeFileSync("data/spending.json", JSON.stringify(feed) + "\n");
