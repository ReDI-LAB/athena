"use client";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";

export default function LanguageSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const { language, setLanguage } = useLanguage();
  const t = translations[language].header;
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close the dropdown when clicking outside.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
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
    <div
      ref={dropdownRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
          dropdownRef.current?.querySelector("button")?.focus();
        }
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={t.selectLanguage}
        className="flex w-fit items-center gap-2 rounded-full border-[1.5px] border-[#7A8B99] py-2 pl-3.5 pr-3 text-brand-navy"
      >
        <Globe size={20} aria-hidden="true" />

        <span className="text-base font-medium leading-4.75">
          {language.toUpperCase()}
        </span>

        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {/* Language options */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 min-w-36 rounded-lg border border-gray-200 bg-white p-2 shadow-lg">
          {[
            { code: "de", label: "Deutsch" },
            { code: "en", label: "English" },
          ].map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => {
                setLanguage(option.code as "en" | "de");
                setIsOpen(false);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-sm text-brand-navy hover:bg-brand-light"
            >
              {option.label}

              {language === option.code && (
                <Check size={16} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
