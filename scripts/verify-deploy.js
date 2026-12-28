import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import manifest from "../dist/.vite/manifest.json" with { type: "json" };

const revision = process.argv[2];
assert.match(revision, /^[a-f0-9]{40}$/);
const client = manifest["src/client.jsx"];
const assets = [client.file, ...client.css];

async function request(path) {
  const response = await fetch("https://taxdaq.org" + path, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(response.status, 200, path);
  return response;
}

async function checkPage(path, language) {
  const response = await request(path);
  assert.equal(response.headers.get("x-taxdaq-revision"), revision);
  assert.equal(response.headers.get("content-language"), language);
  const html = await response.text();
  for (const asset of assets) assert.ok(html.includes("/" + asset), asset);
}

// Different edges can serve the previous revision briefly during rollout.
for (let attempt = 1; ; attempt++) {
  try {
    await Promise.all([checkPage("/", "en"), checkPage("/pt-br", "pt-BR")]);
    for (const asset of assets) {
      const response = await request("/" + asset);
      assert.match(
        response.headers.get("content-type"),
        asset.endsWith(".js") ? /javascript/ : /text\/css/,
      );
      await response.body.cancel();
    }
    console.log("Verified taxdaq.org and /pt-br with assets for", revision);
    break;
  } catch (error) {
    if (attempt === 15) throw error;
    console.log("Waiting for rollout", attempt, error.message);
    await wait(5000);
  }
}
