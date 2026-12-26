import {
  useLocale,
  Locale,
  forLanguage,
  normalize,
  pagePath,
} from "./locale.js";
import React, { useEffect, useState } from "react";
import { Menu, X, Languages } from "lucide-react";
import { Clock, Ticker } from "./clock.jsx";
import { codes, link, slug } from "./model.js";
import { Picker, Flag } from "./common.jsx";
import {
  profiles,
  supported,
  Personal,
  Spending,
  Hidden,
  History,
  Sources,
} from "./profiles.jsx";
import { Countries, Correlation, Efficiency } from "./explore.jsx";
export const nav = {
  "/": "Clock",
  "/my-taxes": "My Taxes",
  "/spending": "Spending",
  "/countries": "Countries",
  "/correlation": "Correlation",
  "/history": "History",
  "/sources": "Sources",
};
export const pages = {
  "/sitemap": SiteIndex,
  "/": Clock,
  "/my-taxes": Personal,
  "/spending": Spending,
  "/countries": Countries,
  "/correlation": Correlation,
  "/efficiency": Efficiency,
  "/history": History,
  "/hidden-tax": Hidden,
  "/sources": Sources,
};
export const routeNames = {
  ...nav,
  "/sitemap": "Search the TAXDAQ site map",
  "/efficiency": "Government efficiency",
  "/hidden-tax": "Hidden tax calculator",
};
export const directory = Object.fromEntries(codes.map((k) => [link(k), k]));
export const restricted = ["/my-taxes", "/spending", "/history", "/hidden-tax"];
export const researchRoutes = Object.fromEntries(
  restricted.flatMap((path) =>
    supported.map((code) => [path + "/" + slug(code), { section: path, code }]),
  ),
);
researchRoutes["/history/temporary-taxes-that-became-permanent"] = {
  section: "/history",
  code: "US",
  temporary: true,
};
export const route = (path, k) =>
  path === "/"
    ? link(k)
    : restricted.includes(path) && profiles[k]
      ? path + "/" + slug(k)
      : path + "?country=" + k;
export function App(props) {
  const [lang, setLang] = useState(props.lang || "en");
  function switchLanguage(e, next) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    document.cookie =
      "taxdaq-lang=" + next + "; Path=/; Max-Age=31536000; SameSite=Lax";
    history.replaceState(
      null,
      "",
      pagePath(props.path, next) + location.search + location.hash,
    );
    document.documentElement.lang = next;
    const meta = props.meta[next];
    document.title = meta.title;
    document.querySelector('link[rel="canonical"]').href = meta.canonical;
    for (const [key, value] of Object.entries({
      "og:title": meta.title,
      "og:description": meta.description,
      "og:url": meta.canonical,
      "og:locale": next === "en" ? "en_US" : "pt_BR",
    }))
      document.querySelector('meta[property="' + key + '"]').content = value;
    document.querySelector("meta[name=description]").content = meta.description;
    const json = document.querySelector('script[type="application/ld+json"]');
    json.textContent = JSON.stringify({
      ...JSON.parse(json.textContent),
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      inLanguage: next,
    });
    setLang(next);
  }
  return (
    <Locale.Provider value={forLanguage(lang)}>
      <Shell {...props} switchLanguage={switchLanguage} />
    </Locale.Provider>
  );
}
function Shell({ path, code, clocks, daily, start, geo, switchLanguage }) {
  const { pt, tr, names, url, link, codes } = useLocale();

  let [now, N] = useState(start),
    [opened, O] = useState(start),
    [menu, M] = useState(false),
    [feeds, D] = useState({ clocks, daily });
  const section =
      researchRoutes[path]?.section || (directory[path] ? "/" : path),
    Content = pages[section],
    active =
      { "/efficiency": "/correlation", "/hidden-tax": "/my-taxes" }[section] ||
      section;
  useEffect(() => {
    let begin = Number(sessionStorage.getItem("taxdaq-opened")) || Date.now();
    sessionStorage.setItem("taxdaq-opened", begin);
    O(begin);
    if (
      path === "/" &&
      !new URLSearchParams(location.search).has("country") &&
      localStorage.getItem("taxdaq-region") &&
      names[localStorage.getItem("taxdaq-region")] &&
      localStorage.getItem("taxdaq-region") !== code
    )
      location.replace(link(localStorage.getItem("taxdaq-region")));
    let timer = setInterval(
      () => {
        if (!document.hidden) N(Date.now());
      },
      section === "/" ? 80 : 1500,
    );
    let update = setInterval(async () => {
      if (document.hidden) return;
      try {
        let r = await fetch("/api/feeds?country=" + code);
        if (r.ok) D(await r.json());
      } catch {}
    }, 900000);
    return () => {
      clearInterval(timer);
      clearInterval(update);
    };
  }, []);
  const href = (p) => url(route(p, code));
  const other = pt ? "en" : "pt-BR";
  return (
    <>
      <header>
        <div className="wrap">
          <a href={href("/")} className="logo">
            <img src="/mark.svg" width="36" height="34" alt="" />
            TAXDAQ
          </a>
          <nav className={menu ? "open" : ""}>
            {Object.entries(nav).map(([k, t]) => (
              <a
                key={k}
                className={k === active ? "active" : ""}
                href={href(k)}
              >
                {tr(t)}
              </a>
            ))}
          </nav>
          <div className="preferences">
            <a
              className="language"
              lang={other}
              href={pagePath(path, other)}
              onClick={(e) => switchLanguage(e, other)}
              title={
                pt ? "Switch to English" : "Mudar para português do Brasil"
              }
            >
              <Languages size={17} />
              {pt ? "EN" : "PT-BR"}
            </a>
            <Picker
              code={code}
              path={section}
              list={restricted.includes(section) ? supported : codes}
            />
          </div>
          <button
            className="hamburger"
            aria-label={tr("Toggle navigation")}
            onClick={() => M(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <Ticker clocks={feeds.clocks} now={now} />
      <main className={"wrap " + (section === "/" ? "home" : "page")}>
        {geo && restricted.includes(section) && geo !== code && (
          <p>
            {tr("No detailed study yet for")} {names[geo].name}
            {tr(". Showing")} {names[code].name}
            {tr(". Choose another profile above.")}
          </p>
        )}
        <Content
          temporary={researchRoutes[path]?.temporary}
          {...feeds}
          code={code}
          now={now}
          opened={opened}
          profile={profiles[code]}
        />
        {profileLinks(section, code, { tr, names, url })}
      </main>
      <footer className="wrap">
        <div>
          <b>TAXDAQ</b> &nbsp; {tr("Follow the money.")}
        </div>
        <a href={href("/hidden-tax")}>{tr("Hidden taxes")}</a>
        <a href={href("/efficiency")}>{tr("Efficiency")}</a>
        <a href={url("/sources")}>{tr("Method & sources")}</a>
        <a href={url("/sitemap")}>{tr("Site map")}</a>
        <a href="https://tokens4humanity.com">Tokens4Humanity ↗</a>
      </footer>
    </>
  );
}

function profileLinks(section, code, { tr, names, url }) {
  if (!restricted.includes(section) && section !== "/") return null;
  const links =
    section === "/"
      ? profiles[code]
        ? restricted.map((p) => [route(p, code), routeNames[p]])
        : []
      : supported.map((k) => [route(section, k), names[k].name]);
  if (!links.length) return null;
  return (
    <div className="controls">
      {links.map(([href, t]) => (
        <a key={t} href={url(href)}>
          {tr(t)}
        </a>
      ))}
      {section === "/history" && (
        <a href={url("/history/temporary-taxes-that-became-permanent")}>
          {tr("Temporary Taxes That Became Permanent")}
        </a>
      )}
    </div>
  );
}

function SiteIndex() {
  const { tr, names, url } = useLocale();

  const [q, Q] = useState("");
  const rows = [
    ...Object.entries(routeNames).map(([p, t]) => [p, tr(t)]),
    ...Object.entries(researchRoutes).map(([path, r]) => [
      path,
      r.temporary
        ? tr("Temporary Taxes That Became Permanent")
        : names[r.code].name + " · " + tr(routeNames[r.section]),
      r.temporary ? null : r.code,
    ]),
    ...Object.entries(directory).map(([p, k]) => [
      p,
      names[k].name + " " + tr("· Tax data"),
      k,
    ]),
  ];
  const filtered = rows.filter(([path, title, k]) =>
    normalize(title + " " + path + " " + (k ? names[k].iso3 : "")).includes(
      normalize(q),
    ),
  );
  return (
    <>
      <h1>{tr("Site map")}</h1>
      <p>
        {tr(
          "Search by country or topic. Country pages show data availability, including gaps.",
        )}
      </p>
      <input
        type="search"
        aria-label={tr("Search the site map")}
        placeholder={tr("Search countries and topics")}
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <div className="directory">
        {filtered.map(([p, t, k]) => (
          <a href={url(p)} key={p}>
            {k && <Flag code={k} />} {tr(t)}
          </a>
        ))}
      </div>
      {!filtered.length && <p>{tr("No results for that search.")}</p>}
    </>
  );
}
