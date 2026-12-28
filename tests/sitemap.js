import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createServer } from "vite";
import { languages, pagePath } from "../src/locale.js";
import clocks from "../data/clocks.json" with { type: "json" };

// Load the application registries separately from the Worker's sitemap.
// An empty database selects the committed snapshot. No live feeds or credentials.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { pages, directory, researchRoutes, routeNames } =
    await vite.ssrLoadModule("/src/app.jsx");
  const { default: worker } = await vite.ssrLoadModule("/worker.jsx");
  const origin = "https://taxdaq.org";
  const env = {
    DB: { prepare: () => ({ all: async () => ({ results: [] }) }) },
  };
  const request = (path) => worker.fetch(new Request(origin + path), env);
  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  assert.ok(
    (await robots.text()).includes("Sitemap: " + origin + "/sitemap.xml"),
  );
  const response = await request("/sitemap.xml");
  assert.equal(response.status, 200);
  const xml = await response.text();
  assert.match(
    xml,
    /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/,
  );
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.equal(urls.length, new Set(urls).size, "Duplicate sitemap URLs");
  assert.deepEqual(
    Object.keys(pages).sort(),
    Object.keys(routeNames).sort(),
    "Every public page needs a named route",
  );
  const expected = new Set();
  for (const route of [
    ...Object.keys(pages),
    ...Object.keys(researchRoutes),
    ...Object.keys(directory),
  ]) {
    for (const lang of languages) {
      const path = pagePath(route, lang);
      const page = await request(path);
      assert.equal(page.status, 200, path);
      const html = await page.text();
      const noindex =
        /\bnoindex\b/i.test(page.headers.get("X-Robots-Tag") || "") ||
        /<meta\b(?=[^>]*name=["']robots["'])[^>]*\bnoindex\b/i.test(html);
      assert.equal(
        noindex,
        Boolean(directory[route] && !clocks[directory[route]]),
        path,
      );
      if (noindex) continue;
      assert.ok(
        html.includes('rel="canonical" href="' + origin + path + '"'),
        path,
      );
      expected.add(origin + path);
    }
  }
  // Standalone HTML in dist would bypass the Worker's route and metadata checks.
  for (const file of readdirSync("dist", { recursive: true })) {
    assert(
      !/\.html?$/i.test(file),
      "Register this HTML as a page route: " + file,
    );
  }
  for (const url of expected)
    assert(urls.includes(url), "Missing from sitemap: " + url);
  for (const url of urls)
    assert(expected.has(url), "Unexpected sitemap entry: " + url);
  console.log(
    "Verified",
    urls.length,
    "canonical sitemap URLs across",
    languages.join(", "),
  );
} finally {
  await vite.close();
}
