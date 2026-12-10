import { NextResponse, type NextRequest } from "next/server";

import { MARKETING_ONLY } from "@/lib/launch";

/** Mode marketing-only: semua halaman selain landing dialihkan ke `/`. */
export function proxy(request: NextRequest) {
  if (!MARKETING_ONLY || request.nextUrl.pathname === "/") return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  // Lewati aset statis dan file di public/ (yang punya ekstensi).
  matcher: ["/((?!_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
