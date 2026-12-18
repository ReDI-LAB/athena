"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../i18n/translations";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { language } = useLanguage();
  const t = translations[language].header;

  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        {/* Athena brand */}
        <Link
          href="/"
          className="text-xl font-bold text-brand-navy sm:text-2xl"
        >
          athena<span className="text-brand-orange">.</span>
        </Link>

        {/* Navigation and language switcher */}
        <div className="flex items-center gap-2 sm:gap-8">
          {/* Desktop navigation */}
          <div className="hidden items-center gap-8 sm:flex">
            <a
              href="#search"
              className="whitespace-nowrap text-lg font-bold text-black"
            >
              {t.findRepair}
            </a>

            <a
              href="#how-it-works"
              className="whitespace-nowrap text-lg font-normal text-black"
            >
              {t.howItWorks}
            </a>
          </div>

          <LanguageSwitcher />

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="flex items-center justify-center p-2 text-brand-navy sm:hidden"
            aria-label={isMenuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </nav>

      {/* Mobile navigation */}
      {isMenuOpen && (
        <div
          id="mobile-navigation"
          className="flex flex-col gap-4 border-t border-gray-200 px-4 py-4 sm:hidden"
        >
          <a
            href="#search"
            onClick={() => setIsMenuOpen(false)}
            className="text-sm font-bold text-brand-navy"
          >
            Find a repair
          </a>

          <a
            href="#how-it-works"
            onClick={() => setIsMenuOpen(false)}
            className="text-sm text-brand-navy"
          >
            How it works
          </a>
        </div>
      )}
    </header>
  );
}
