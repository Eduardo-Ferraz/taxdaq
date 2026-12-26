import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Clock, Ticker } from "./clock.jsx";
import { names, codes, link, slug } from "./model.js";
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
export function App({ path, code, clocks, daily, start, geo }) {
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
  const href = (p) => route(p, code);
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
                {t}
              </a>
            ))}
          </nav>
          <Picker
            code={code}
            path={section}
            list={restricted.includes(section) ? supported : codes}
          />
          <button
            className="hamburger"
            aria-label="Toggle navigation"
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
            No detailed study yet for {names[geo].name}. Showing{" "}
            {names[code].name}. Choose another profile above.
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
        {profileLinks(section, code)}
      </main>
      <footer className="wrap">
        <div>
          <b>TAXDAQ</b> &nbsp; Follow the money.
        </div>
        <a href={href("/hidden-tax")}>Hidden taxes</a>
        <a href={href("/efficiency")}>Efficiency</a>
        <a href="/sources">Method & sources</a>
        <a href="/sitemap">Site map</a>
        <a href="https://tokens4humanity.com">Tokens4Humanity ↗</a>
      </footer>
    </>
  );
}

function profileLinks(section, code) {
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
        <a key={t} href={href}>
          {t}
        </a>
      ))}
      {section === "/history" && (
        <a href="/history/temporary-taxes-that-became-permanent">
          Temporary Taxes That Became Permanent
        </a>
      )}
    </div>
  );
}

function SiteIndex() {
  const [q, Q] = useState("");
  const rows = [
    ...Object.entries(routeNames),
    ...Object.entries(researchRoutes).map(([path, r]) => [
      path,
      r.temporary
        ? "Temporary Taxes That Became Permanent"
        : names[r.code].name + " · " + routeNames[r.section],
      r.temporary ? null : r.code,
    ]),
    ...Object.entries(directory).map(([p, k]) => [
      p,
      names[k].name + " · Tax data",
      k,
    ]),
  ];
  const filtered = rows.filter(([path, title, k]) =>
    (title + " " + path + " " + (k ? names[k].iso3 : ""))
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <h1>Site map</h1>
      <p>
        Search by country or topic. Country pages show data availability,
        including gaps.
      </p>
      <input
        type="search"
        aria-label="Search the site map"
        placeholder="Search countries and topics"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <div className="directory">
        {filtered.map(([p, t, k]) => (
          <a href={p} key={p}>
            {k && <Flag code={k} />} {t}
          </a>
        ))}
      </div>
      {!filtered.length && <p>No results for that search.</p>}
    </>
  );
}
