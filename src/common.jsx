import { useLocale, normalize } from "./locale.js";
import React, { useState, useRef } from "react";
import { ChevronDown, Search, X, Info, ArrowUpRight } from "lucide-react";
import { slug } from "./model.js";
export function Flag({ code }) {
  return (
    <img
      className="flag"
      alt=""
      width="22"
      height="16"
      src={"/flags/" + code.toLowerCase() + ".svg"}
    />
  );
}
export function Switch({ value, set, options, label }) {
  const { tr } = useLocale();

  return (
    <div className="switch" role="group" aria-label={label || tr("View")}>
      {Object.entries(options)
        .sort(([a], [b]) => Number(b === "today") - Number(a === "today"))
        .map(([v, text]) => (
          <button key={v} aria-pressed={value === v} onClick={() => set(v)}>
            {tr(text)}
          </button>
        ))}
    </div>
  );
}
export function Select({ value, set, options, label }) {
  const { tr } = useLocale();

  return (
    <label className="select">
      {label && <span>{label}</span>}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {Object.entries(options).map(([v, text]) => (
          <option key={v} value={v}>
            {tr(text)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Picker({ code, list, onChange, path }) {
  const { tr, names, link, url, codes } = useLocale();

  list ??= codes;
  const ref = useRef(),
    [q, Q] = useState(""),
    [open, O] = useState(false);
  const matches = list.filter((k) =>
    normalize(names[k].name + " " + names[k].iso3 + " " + k).includes(
      normalize(q),
    ),
  );
  function choose(k) {
    ref.current.close();
    if (onChange) onChange(k);
    else {
      localStorage.setItem("taxdaq-region", k);
      location.href =
        path === "/" || path.startsWith("/countries/")
          ? link(k)
          : list !== codes
            ? url(path + "/" + slug(k))
            : url(path + "?country=" + k);
    }
  }
  return (
    <>
      <button
        className="picker"
        title={names[code].name}
        onClick={() => {
          Q("");
          O(true);
          ref.current.showModal();
          ref.current.querySelector("input").focus();
        }}
      >
        <Flag code={code} />
        <span>{names[code].name}</span>
        <ChevronDown size={16} />
      </button>
      <dialog
        ref={ref}
        onClose={() => O(false)}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div className="modal">
          <div className="line">
            <h2>{tr("Choose a country")}</h2>
            <button
              aria-label={tr("Close")}
              onClick={() => ref.current.close()}
            >
              <X />
            </button>
          </div>
          <div className="search">
            <Search size={18} />
            <input
              autoComplete="off"
              placeholder={tr("Search countries")}
              value={q}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches.length) choose(matches[0]);
              }}
            />
          </div>
          <div className="results">
            {open &&
              matches.map((k) => (
                <button
                  key={k}
                  onClick={() => choose(k)}
                  aria-pressed={code === k}
                >
                  <Flag code={k} />
                  {names[k].name}
                </button>
              ))}
            {!matches.length && <p>{tr("No matching country")}</p>}
          </div>
        </div>
      </dialog>
    </>
  );
}
export function Note({ children }) {
  return (
    <div className="note">
      <Info size={16} />
      <div>{children}</div>
    </div>
  );
}
export function SourceList({ items }) {
  const { tr } = useLocale();

  return (
    <div className="sources">
      {items.map(([t, h]) => (
        <a key={t} href={h} target="_blank" rel="noreferrer">
          {tr(t)}
          <ArrowUpRight size={15} />
        </a>
      ))}
    </div>
  );
}
export function More({ code, profile }) {
  const { tr, names } = useLocale();

  return (
    <details>
      <summary>
        {tr("Sources for")} {names[code].name}
      </summary>
      <SourceList items={profile.sources} />
    </details>
  );
}
