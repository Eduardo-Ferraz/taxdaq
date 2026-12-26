import React from "react";
import { renderToString } from "react-dom/server.browser";
import {
  App,
  directory,
  routeNames,
  restricted,
  researchRoutes,
} from "./src/app.jsx";
import { profiles } from "./src/profiles.jsx";
import { tape } from "./src/clock.jsx";
import { names } from "./src/model.js";
import { refresh } from "./src/feed.js";
import clocks from "./data/clocks.json";
import daily from "./data/daily.json";
const host = "https://taxdaq.tokens4humanity.com";
const fallback = { clocks, daily },
  paths = [
    ...Object.keys(routeNames),
    ...Object.keys(directory),
    ...Object.keys(researchRoutes),
  ];
const titles = {
  "/": "Live Tax Clock",
  "/my-taxes": "Your life in taxes calculator",
  "/spending": "Where does my tax money go?",
  "/countries": "Global tax rankings and world map",
  "/correlation": "Tax vs. quality of life",
  "/history": "History of taxation and temporary taxes",
  "/sources": "Tax data sources and methodology",
};
const boot = new Set();
let cached,
  until = 0;
async function read(env) {
  if (cached && Date.now() < until) return cached;
  let data = { ...fallback },
    updated = {};
  try {
    for (let row of (await env.DB.prepare("SELECT * FROM feeds").all())
      .results) {
      data[row.name] = JSON.parse(row.payload);
      updated[row.name] = row.refreshed;
    }
  } catch (e) {
    console.error("Using bundled fallback", String(e));
  }
  cached = { ...data, updated };
  until = Date.now() + 60000;
  return cached;
}
async function feeds(env, code) {
  const data = await read(env);
  return {
    clocks: Object.fromEntries(
      [...tape, code]
        .filter((k) => data.clocks[k])
        .map((k) => [k, data.clocks[k]]),
    ),
    daily: code === "US" ? data.daily : [],
    updated: data.updated,
  };
}
export async function publish(env, key) {
  const next = await refresh(key),
    old = (await read(env))[key];
  if (key === "daily" && next[0][0] < old[0][0]) throw Error("Old report");
  if (
    key === "clocks" &&
    Object.entries(old).some(
      ([k, r]) =>
        !next[k] ||
        r.year > next[k].year ||
        r.total / next[k].total > 10 ||
        next[k].total / r.total > 10,
    )
  )
    throw Error("Annual series changed materially. Review before publishing.");
  await env.DB.prepare(
    "INSERT OR REPLACE INTO feeds(name,refreshed,payload) VALUES(?,?,?)",
  )
    .bind(key, new Date().toISOString(), JSON.stringify(next))
    .run();
  until = 0;
}
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export default {
  async scheduled(controller, env) {
    await publish(env, controller.cron === "17 * * * *" ? "daily" : "clocks");
  },
  async fetch(req, env, ctx) {
    const u = new URL(req.url),
      path = u.pathname;
    const text = (body, type = "text/plain", status = 200) =>
      new Response(body, {
        status,
        headers: {
          "content-type": type + "; charset=utf-8",
          "cache-control": "public,max-age=600",
        },
      });
    if (path === "/robots.txt")
      return text("User-agent: *\nAllow: /\nSitemap: " + host + "/sitemap.xml");
    if (path === "/sitemap.xml")
      return text(
        '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths
            .filter((p) => !directory[p] || clocks[directory[p]])
            .map((p) => "<url><loc>" + host + p + "</loc></url>")
            .join("") +
          "</urlset>",
        "application/xml",
      );
    const wanted =
      researchRoutes[path]?.code ||
      u.searchParams.get("country") ||
      req.cf?.country;
    const geo = Object.hasOwn(names, wanted) ? wanted : "US";
    const code =
      directory[path] ||
      (restricted.includes(path) && !profiles[geo] ? "US" : geo);
    if (path === "/api/feeds")
      return Response.json(await feeds(env, code), {
        headers: { "Cache-Control": "private,max-age=60" },
      });
    if (!paths.includes(path))
      return text(
        'Page unavailable. Return to <a href="/">TAXDAQ</a>.',
        "text/html",
        404,
      );
    const props = {
      path,
      code,
      geo,
      start: Date.now(),
      ...(await feeds(env, code)),
    };
    const researchTitle = researchRoutes[path]?.temporary
      ? "Temporary Taxes That Became Permanent"
      : researchRoutes[path]
        ? names[code].name + " · " + titles[researchRoutes[path].section]
        : null;
    const title =
      (researchTitle ||
        (directory[path]
          ? names[code].name + " tax clock and annual revenue"
          : titles[path] || routeNames[path])) + " | TAXDAQ";
    const description = directory[path]
      ? "Explore " +
        names[code].name +
        " tax receipts, annual figures and estimated collections today."
      : (researchTitle || titles[path] || routeNames[path]) +
        ". Follow the money with TAXDAQ. Explore taxes, spending and public outcomes using reported data and clearly labeled estimates.";
    if (path === "/" && ctx)
      for (const k of ["daily", "clocks"]) {
        if (!props.updated[k] && !boot.has(k)) {
          boot.add(k);
          ctx.waitUntil(
            publish(env, k).catch((e) =>
              console.error("Initial feed unavailable", k, String(e)),
            ),
          );
        }
      }
    const html = renderToString(<App {...props} />);
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${host + path}"><meta property="og:url" content="${host + path}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:image" content="${host}/tributum.webp"><meta property="og:type" content="website"><meta name="twitter:card" content="summary"><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/assets/client.css"><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": path === "/" ? "WebSite" : "WebPage", name: title, url: host + path, description, publisher: { "@type": "Organization", name: "Tokens4Humanity" } })}</script></head><body><div id="root">${html}</div><script type="application/json" id="initial">${JSON.stringify(props).replaceAll("<", "\\u003c")}</script><script type="module" src="/assets/app.js"></script></body></html>`,
      {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private,no-store",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "X-Robots-Tag":
            directory[path] && !props.clocks[code]
              ? "noindex"
              : "index, follow",
        },
      },
    );
  },
};
