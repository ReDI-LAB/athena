"use client";

import { useState } from "react";
import { X } from "lucide-react";

import CategorySelect from "./CategorySelect";
import DistrictSelect from "./DistrictSelect";

// Values passed from the main page to the search form.
type RepairSearchFormProps = {
  category: string;
  searchText: string;
  district: string;
  parsing: boolean;
  parseError: string;
  loading: boolean;
  onCategoryChange: (value: string) => void;
  onSearchTextChange: (value: string) => void;
  onDistrictChange: (value: string) => void;
  onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
};

export default function RepairSearchForm({
  category,
  searchText,
  district,
  parsing,
  parseError,
  loading,
  onCategoryChange,
  onSearchTextChange,
  onDistrictChange,
  onSubmit,
}: RepairSearchFormProps) {
  // Preferences are currently UI-only and are not sent to the backend.
  const [priority, setPriority] = useState("nearest");

  return (
    <form
      id="search"
      onSubmit={onSubmit}
      className="w-full max-w-2xl rounded-xl bg-white p-4 shadow-md sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:gap-4">
        {/* Category selector and repair description */}
        <div>
          <label
            htmlFor="repair-search"
            className="block mb-2 text-xs font-medium uppercase tracking-widest text-brand-blue"
          >
            What needs fixing?
          </label>

          <div className="flex flex-col rounded-lg border-[1.8px] border-brand-border bg-brand-light focus-within:ring-1 focus-within:ring-brand-blue sm:flex-row sm:items-center sm:border-0 sm:focus-within:ring-2">
            <CategorySelect
              category={category}
              onCategoryChange={onCategoryChange}
            />
            <div className="mx-3 h-px bg-gray-300 sm:mx-0 sm:h-6 sm:w-px" />
            {/* Search input with clear button */}
            <div className="relative w-full min-w-0 sm:flex-1">
              <textarea
                id="repair-search"
                rows={2}
                value={searchText}
                onChange={(e) => onSearchTextChange(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="e.g. Broken coffee machine"
                className="block min-h-20 w-full min-w-0 resize-none bg-transparent px-3 py-3 pr-10 text-sm text-brand-navy outline-none sm:h-11 sm:min-h-0"
              />

              {searchText && (
                <button
                  type="button"
                  onClick={() => onSearchTextChange("")}
                  aria-label="Clear search"
                  title="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:bg-gray-200 hover:text-brand-navy"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Parser status and error */}
          {parsing && (
            <p role="status" className="mt-2 text-sm text-brand-blue">
              Analyzing your repair request...
            </p>
          )}

          {parseError && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {parseError}
            </p>
          )}
        </div>

        {/* Munich district selection */}
        <DistrictSelect
          district={district}
          onDistrictChange={onDistrictChange}
        />

        {/* Optional preferences - not connected to the backend yet */}
        <div className="mt-2 sm:mt-4">
          <p className="mb-3 text-sm text-brand-navy sm:text-base">
            What matters most?
            <span className="ml-2 rounded bg-brand-light px-2 py-1 text-[10px] font-normal text-brand-muted">
              OPTIONAL
            </span>
          </p>

          <div className="flex flex-wrap gap-2">
            {[
              { value: "nearest", label: "Nearest to me" },
              { value: "soonest", label: "Soonest available" },
              { value: "lowest_cost", label: "Lowest cost" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setPriority(option.value)}
                aria-pressed={priority === option.value}
                className={`rounded-full border px-4 py-2 text-sm font-normal transition-colors ${
                  priority === option.value
                    ? "border-brand-navy bg-brand-navy text-white"
                    : "border-brand-border bg-white text-brand-navy hover:bg-brand-light"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Submit repair search */}
        <button
          type="submit"
          disabled={loading || parsing}
          className="w-full rounded-lg bg-brand-orange px-4 py-3 text-sm font-semibold text-brand-navy hover:bg-brand-orange-hover disabled:opacity-50 sm:text-base"
        >
          {loading ? "Loading..." : "Find a repair option"}
        </button>

        <p className="text-center text-xs text-gray-500">
          No account needed · Matches shown instantly
        </p>
      </div>
    </form>
  );
}
