"use client";

import Link from "next/link";
import { AuthLink } from "./cta";
import { useState } from "react";

import { NAV } from "./data";
import { Icon, Logo } from "./ui";

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/95 backdrop-blur-[10px]">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-4 px-4 md:h-16 md:gap-8 md:px-6">
        <Link href="#top" className="mr-auto md:mr-0">
          <Logo />
        </Link>
        <nav aria-label="Navigasi utama" className="mr-auto hidden gap-6 text-[15px] font-medium md:flex">
          {NAV.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <AuthLink href="/sign-in" className="hidden text-[15px] font-medium md:block">
          Masuk
        </AuthLink>
        <AuthLink href="/sign-up" className="pill blk !h-9 !px-4 !text-[15px]">
          Coba gratis
        </AuthLink>
        <button
          type="button"
          className="-mr-2 grid size-11 place-items-center md:hidden"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} size={20} />
        </button>
      </div>
      {open && (
        <nav
          aria-label="Menu seluler"
          className="absolute inset-x-0 top-14 flex flex-col border-b border-black/10 bg-white px-4 pb-4 pt-2 shadow-[0_20px_30px_rgba(0,0,0,.08)] md:hidden"
        >
          {NAV.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex min-h-[52px] items-center justify-between border-b border-black/[0.06] text-lg font-semibold"
            >
              {l.label}
              <Icon d="M9 6l6 6-6 6" size={16} stroke="rgba(0,0,0,.4)" />
            </a>
          ))}
          <AuthLink href="/sign-in" className="flex min-h-[52px] items-center text-lg font-semibold">
            Masuk
          </AuthLink>
        </nav>
      )}
    </header>
  );
}
