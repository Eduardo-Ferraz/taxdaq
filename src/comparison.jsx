import React from "react";
import { Plus, X } from "lucide-react";
import { Flag, Picker } from "./common.jsx";
import { useLocale } from "./locale.js";
import { comparisonPath, salaryCountries } from "./comparison.js";

export function CountryComparison({ code, compare, onChange }) {
  const { pt, codes, names, url } = useLocale();
  const salary = !!onChange;
  const list = (salary ? salaryCountries : codes).filter((c) => c !== code);
  const button = pt ? "Comparar" : "Compare";
  const remove = pt ? "Encerrar comparação" : "End comparison";
  function set(other) {
    if (salary) onChange(other);
    else
      location.href = url(comparisonPath("/debt", code, other)) + location.hash;
  }
  return (
    <div className="country-comparison">
      <span className="primary-country">
        <Flag code={code} />
        {names[code].name}
      </span>
      {compare ? (
        <>
          <span className="country-vs">×</span>
          {salary ? (
            <span className="secondary-country">
              <Flag code={compare} />
              {names[compare].name}
            </span>
          ) : (
            <Picker code={compare} list={list} onChange={set} />
          )}
          <button
            type="button"
            className="end-comparison"
            onClick={() => set(null)}
            aria-label={remove}
            title={remove}
          >
            <X size={17} />
          </button>
        </>
      ) : salary ? (
        <button
          type="button"
          className="start-comparison"
          onClick={() => set(list[0])}
        >
          <Plus size={16} />
          {pt ? "Comparar com" : "Compare with"} <Flag code={list[0]} />
          {names[list[0]].name}
        </button>
      ) : (
        <Picker
          code={code}
          list={list}
          onChange={set}
          trigger={
            <>
              <Plus size={16} />
              {button}
            </>
          }
        />
      )}
    </div>
  );
}
