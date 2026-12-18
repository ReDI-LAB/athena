"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";

type District = {
  name: string;
  postal_codes: string[];
};

type DistrictSelectProps = {
  district: string;
  onDistrictChange: (value: string) => void;
};

export default function DistrictSelect({
  district,
  onDistrictChange,
}: DistrictSelectProps) {
  const { language } = useLanguage();
  const t = translations[language].districts;
  const [districts, setDistricts] = useState<District[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const locationRef = useRef<HTMLDivElement>(null);

  // Load Munich districts from the backend.
  useEffect(() => {
    async function loadDistricts() {
      try {
        const response = await fetch("/api/options/districts");

        if (!response.ok) {
          throw new Error("Could not load Munich districts");
        }

        const result: (District | string)[] = await response.json();

        // Support both the old and new backend response formats.
        const normalizedDistricts = result.map((item) =>
          typeof item === "string" ? { name: item, postal_codes: [] } : item,
        );

        setDistricts(normalizedDistricts);
      } catch (error) {
        console.error("Failed to load districts:", error);
      }
    }

    loadDistricts();
  }, []);

  // Close suggestions when clicking outside.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        locationRef.current &&
        !locationRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter suggestions by district name or postal code.
  const searchValue = district.trim().toLowerCase();

  const filteredDistricts = districts.filter(
    (item) =>
      item.name.toLowerCase().includes(searchValue) ||
      item.postal_codes.some((code) => code.startsWith(searchValue)),
  );

  return (
    <div>
      <label
        htmlFor="district"
        className="mb-2 block text-xs font-medium uppercase tracking-widest text-brand-blue sm:text-sm"
      >
        {t.label}
      </label>

      <div ref={locationRef} className="relative z-10">
        <MapPin
          size={18}
          strokeWidth={2.5}
          aria-hidden="true"
          className="absolute left-3 top-6 -translate-y-1/2 text-brand-navy"
        />

        <input
          id="district"
          type="text"
          value={district}
          onChange={(e) => {
            onDistrictChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setIsOpen(false);
            }
          }}
          placeholder={t.placeholder}
          autoComplete="off"
          className="w-full rounded-lg border-[1.8px] border-brand-border bg-brand-light py-3 pl-10 pr-12 text-brand-navy outline-none focus:ring-1 focus:ring-brand-blue sm:border-0 sm:focus:ring-2"
        />
        {/* Clear selected district */}
        {district && (
          <button
            type="button"
            onClick={() => {
              onDistrictChange("");
              setIsOpen(false);
            }}
            aria-label={t.clearDistrict}
            title="Clear district"
            className="absolute right-3 top-6 -translate-y-1/2 rounded-full p-1 text-gray-500 hover:bg-gray-200 hover:text-brand-navy"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
        {/* Location suggestions */}
        {isOpen && (
          <div className="absolute left-0 top-full z-50 mt-2 w-full rounded-lg border border-gray-200 bg-white p-2 shadow-xl">
            <button
              type="button"
              disabled
              className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-semibold text-brand-blue disabled:cursor-not-allowed"
            >
              <MapPin size={18} aria-hidden="true" />
              {t.currentLocation}
            </button>

            {district.trim().length >= 2 && (
              <>
                <div className="my-2 border-t border-gray-200" />

                <p className="px-3 mt-2 mb-2 text-xs font-semibold uppercase tracking-widest text-gray-500">
                  {t.districtList}
                </p>

                <div className="max-h-52 overflow-y-auto">
                  {filteredDistricts.length > 0 ? (
                    filteredDistricts.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => {
                          onDistrictChange(item.name);
                          setIsOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left text-sm text-brand-navy hover:bg-brand-light"
                      >
                        <span className="text-sm font-medium">{item.name}</span>

                        {district === item.name && (
                          <span
                            className="ml-2 text-brand-blue"
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                        )}
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-3 text-sm text-gray-500">
                      {t.noResults}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
