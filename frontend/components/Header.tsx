"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="w-full border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex h-10 w-fit items-center gap-2.25 py-2">
          <span className="text-[10px] font-extrabold leading-none tracking-normal text-brand-navy">
            Logo
          </span>
          <span className="text-[19px] font-bold leading-none tracking-normal text-brand-navy">
            Brand name
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-12 sm:flex">
          <a
            href="#search"
            className="whitespace-nowrap text-lg font-bold text-black"
          >
            Find a repair
          </a>

          <a
            href="#how-it-works"
            className="whitespace-nowrap text-lg font-normal text-black"
          >
            How it works
          </a>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          className="flex items-center justify-center p-2 text-brand-navy sm:hidden"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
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
