"use client";

import { useEffect, useState } from "react";

type PeopleSearchFieldProps = {
  defaultValue: string;
  labels: { label: string; placeholder: string; hint: string };
};

export function PeopleSearchField({ defaultValue, labels }: PeopleSearchFieldProps) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    const normalizedValue = value.trim();
    if (normalizedValue === defaultValue) return;

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (normalizedValue) params.set("q", normalizedValue);
      else params.delete("q");

      const query = params.toString();
      window.history.replaceState(null, "", query ? `/people?${query}` : "/people");
      window.location.reload();
    }, 500);

    return () => window.clearTimeout(timer);
  }, [defaultValue, value]);

  return (
    <label className="filters-search">
      <span>{labels.label}</span>
      <input
        aria-describedby="people-search-hint"
        autoComplete="off"
        name="q"
        onInput={(event) => setValue(event.currentTarget.value)}
        placeholder={labels.placeholder}
        type="search"
        value={value}
      />
      <small id="people-search-hint">{labels.hint}</small>
    </label>
  );
}
