"use client";

import * as React from "react";

type FilterOption = { value: string; label: string };

function updateQueryParam(name: string, value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  url.searchParams.set("page", "1");
  window.location.href = url.toString();
}

const inputClassName =
  "flex h-10 w-full rounded-[10px] border border-border bg-white px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary transition-all duration-200 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:cursor-not-allowed disabled:opacity-50";

const selectClassName =
  "flex h-10 w-full rounded-[10px] border border-border bg-white px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

export function QueryParamInput({
  name,
  value,
  placeholder,
  type = "text",
  className,
}: {
  name: string;
  value: string;
  placeholder?: string;
  type?: string;
  className?: string;
}) {
  return (
    <input
      type={type}
      name={name}
      defaultValue={value}
      placeholder={placeholder}
      className={className ? `${inputClassName} ${className}` : inputClassName}
      onChange={(event) => updateQueryParam(name, event.currentTarget.value)}
    />
  );
}

export function QueryParamSelect({
  name,
  value,
  options,
  className,
}: {
  name: string;
  value: string;
  options: FilterOption[];
  className?: string;
}) {
  return (
    <select
      name={name}
      value={value}
      className={className ? `${selectClassName} ${className}` : selectClassName}
      onChange={(event) => updateQueryParam(name, event.currentTarget.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
