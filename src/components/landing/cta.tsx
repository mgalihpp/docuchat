import Link from "next/link";

import { MARKETING_ONLY } from "@/lib/launch";

type Props = { href: "/sign-up" | "/sign-in"; className?: string; children: React.ReactNode };

/**
 * Link ke halaman akun. Di mode marketing-only: tombol daftar jadi label
 * "Segera hadir", link masuk disembunyikan.
 */
export function AuthLink({ href, className, children }: Props) {
  if (!MARKETING_ONLY) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  if (href === "/sign-in") return null;
  return (
    <span aria-disabled="true" className={`${className ?? ""} cursor-default opacity-60`}>
      Segera hadir
    </span>
  );
}
