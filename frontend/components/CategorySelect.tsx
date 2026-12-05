"use client";

import { useEffect, useRef, useState } from "react";

type BackendCategory = {
  key: string;
  label: string;
  parent_key: string | null;
};

type CategoryOption = {
  value: string;
  label: string;
  description?: string;
};
const categoryDescriptions: Record<string, string> = {
  textiles: "Clothes, bags, shoes",
  electronics: "Phones, kitchen appliances, lamps",
};

type CategorySelectProps = {
  category: string;
  onCategoryChange: (value: string) => void;
};

export default function CategorySelect({
  category,
  onCategoryChange,
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryOption[]>([
    {
      value: "",
      label: "All categories",
      description: "Search everything",
    },
  ]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const categoryRef = useRef<HTMLDivElement>(null);
  // Load categories from the backend.
  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch("/api/options/categories?lang=en");

        if (!response.ok) {
          throw new Error("Could not load categories");
        }

        const result: (BackendCategory | string)[] = await response.json();

        // Support both old and new backend response formats.
        const normalizedCategories = result.map((item) =>
          typeof item === "string"
            ? {
                value: item,
                label: item.charAt(0).toUpperCase() + item.slice(1),
                description: categoryDescriptions[item],
              }
            : {
                value: item.key,
                label: item.label,
                description: categoryDescriptions[item.key],
              },
        );

        setCategories([
          {
            value: "",
            label: "All categories",
            description: "Search everything",
          },
          ...normalizedCategories,
        ]);
      } catch {
        setError("Could not load categories");
      } finally {
        setLoading(false);
      }
    }

    loadCategories();
  }, []);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        categoryRef.current &&
        !categoryRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div ref={categoryRef} className="relative z-50 w-full shrink-0 sm:w-36">
      <button
        type="button"
        aria-label="Select category"
        aria-expanded={isOpen}
        aria-controls="category-options"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between px-3 py-3 text-xs font-semibold text-brand-navy"
      >
        <span>
          {categories.find((item) => item.value === category)?.label ??
            "All categories"}
        </span>

        <span aria-hidden="true">⌄</span>
      </button>

      {isOpen && (
        <div
          id="category-options"
          className="absolute left-0 top-full z-20 mt-2 w-64 rounded-lg border border-gray-200 bg-white p-2 shadow-lg"
        >
          {loading && (
            <p className="px-3 py-2 text-xs text-gray-500">
              Loading categories...
            </p>
          )}

          {error && (
            <p role="alert" className="px-3 py-2 text-xs text-red-600">
              {error}
            </p>
          )}
          {categories.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                onCategoryChange(item.value);
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-brand-light"
            >
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-brand-navy">
                  {item.label}
                </span>
                <span className="text-xs text-gray-500">
                  {item.description}
                </span>
              </span>

              {category === item.value && (
                <span className="ml-2 text-brand-blue" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
