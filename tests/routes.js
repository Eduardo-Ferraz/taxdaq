import assert from "node:assert/strict";
const host = process.env.HOST || "http://localhost:19348";
const xml = await (await fetch(host + "/sitemap.xml")).text();
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
assert.ok(urls.length >= 432);
assert.equal(urls.length, new Set(urls).size);
let queue = [...urls],
  titles = new Set(),
  bad = [];
async function check() {
  while (queue.length) {
    const canonical = queue.shift(),
      pathname = new URL(canonical).pathname;
    try {
      const r = await fetch(host + pathname);
      const body = await r.text();
      assert.equal(r.status, 200);
      const lang = pathname.startsWith("/pt-br") ? "pt-BR" : "en";
      assert.equal(r.headers.get("content-language"), lang);
      assert.ok(body.includes('<html lang="' + lang + '">'));
      for (const alt of ["en", "pt-BR"])
        assert.ok(body.includes('hreflang="' + alt + '"'));
      assert.ok(
        body.includes("<h1>") &&
          body.includes('name="description"') &&
          body.includes('rel="canonical" href="' + canonical + '"') &&
          body.includes("application/ld+json"),
      );
      const title = body.match(/<title>(.*?)<\/title>/)?.[1];
      assert.ok(title && !titles.has(title));
      titles.add(title);
    } catch (e) {
      bad.push([pathname, String(e)]);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, check));
assert.deepEqual(bad, []);
console.log(titles.size, "unique rendered pages verified at", host);
