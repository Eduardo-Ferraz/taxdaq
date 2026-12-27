// Fetch only fixed public feeds. Headlines are rendered as plain text.
const sources = {
  BR: [
    "https://agenciabrasil.ebc.com.br/rss/economia/feed.xml",
    "https://www.bcb.gov.br/api/feed/sitebcb/sitefeeds/noticias",
  ],
  US: [
    "https://www.federalreserve.gov/feeds/press_monetary.xml",
    "https://www.federalreserve.gov/feeds/press_all.xml",
  ],
  XM: ["https://www.ecb.europa.eu/rss/press.html"],
  GB: ["https://www.bankofengland.co.uk/rss/news"],
  CA: ["https://www.bankofcanada.ca/content_type/press-releases/feed/"],
  IN: ["https://www.rbi.org.in/pressreleases_rss.xml"],
  JP: ["https://www.boj.or.jp/en/rss/whatsnew.xml"],
  AU: ["https://www.rba.gov.au/rss/rss-cb-media-releases.xml"],
};

function item(title, link, date) {
  try {
    const url = new URL(link);
    if (
      url.protocol !== "https:" ||
      !title ||
      !Number.isFinite(Date.parse(date)) ||
      Date.parse(date) > Date.now()
    )
      return null;
    return {
      title: title.trim().replace(/\s+/g, " ").slice(0, 220),
      link: url.href,
      source: url.hostname.replace(/^www\./, ""),
      date: new Date(date).toISOString().slice(0, 10),
    };
  } catch {
    return null;
  }
}

export function parseNews(xml) {
  return Array.from(
    xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi),
    ([, , part]) => {
      const field = (name) =>
        part
          .match(
            new RegExp(
              "<" + name + "\\b[^>]*>([\\s\\S]*?)</" + name + ">",
              "i",
            ),
          )?.[1]
          ?.trim()
          .replace(/^<!\[CDATA\[|\]\]>$/g, "")
          .replace(/&amp;/g, "&")
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'");
      return item(
        field("title"),
        field("link") || part.match(/<link [^>]*href="([^"]+)"/)?.[1],
        field("pubDate") || field("updated") || field("dc:date"),
      );
    },
  ).filter(Boolean);
}

async function download(url) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(5000),
    cf: { cacheTtl: 1800, cacheEverything: true },
  });
  if (!r.ok) throw Error("News feed unavailable");
  return r;
}

async function localPress(country) {
  const q = new URLSearchParams({
    query:
      '"' +
      country +
      '" (inflation OR "public debt" OR "central bank" OR "interest rates") sourcelang:english',
    mode: "artlist",
    format: "json",
    timespan: "21d",
    maxrecords: "45",
  });
  const json = await (
    await download("https://api.gdeltproject.org/api/v2/doc/doc?" + q)
  ).json();
  return json.articles
    .filter((a) =>
      /debt|inflation|interest rate|central bank|monetary|bond yield|fiscal|deficit|borrowing/i.test(
        a.title,
      ),
    )
    .map((a) =>
      item(
        a.title,
        a.url,
        a.seendate.replace(/^(\d{4})(\d{2})(\d{2})T.*$/, "$1-$2-$3"),
      ),
    )
    .filter(Boolean);
}

async function countryReports(code) {
  const query = new URLSearchParams({
    countrycode_exact: code,
    lang_exact: "English",
    format: "json",
    rows: "12",
    sort: "lnchdt",
    order: "desc",
    fl: "title,url,lnchdt,countcode",
  });
  const data = await (
    await download("https://search.worldbank.org/api/v2/news?" + query)
  ).json();
  return Object.values(data.documents)
    .filter(
      (d) =>
        d.countcode?.split(",").includes(code) &&
        /^https?:\/\/www\.worldbank\.org\//.test(d.url),
    )
    .map((d) =>
      item(d.title?.["cdata!"], d.url.replace(/^http:/, "https:"), d.lnchdt),
    )
    .filter(Boolean);
}

export async function debtNews(request, code, bank, country) {
  const key = new Request(
    new URL("/api/debt-news?country=" + code, request.url),
  );
  const cache = caches.default,
    hit = await cache.match(key);
  if (hit) return hit;
  const feeds = (sources[bank] || []).map(async (url) =>
    parseNews(await (await download(url)).text()).slice(0, 5),
  );
  if (!feeds.length || bank === "XM")
    feeds.push(localPress(country), countryReports(code));
  const results = await Promise.allSettled(feeds);
  const items = results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .sort((a, b) => b.date.localeCompare(a.date));
  const headlines = items
    .filter(
      (v, i) =>
        items.findIndex((a) => a.link === v.link || a.title === v.title) === i,
    )
    .slice(0, 6);
  const response = Response.json(headlines, {
    headers: {
      "Cache-Control": "public, max-age=" + (headlines.length ? 1800 : 120),
    },
  });
  await cache.put(key, response.clone());
  return response;
}
