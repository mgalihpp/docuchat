"use client";

import { createContext, useContext, type ReactNode } from "react";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  isAdmin: boolean;
  hasPassword: boolean;
};

const Ctx = createContext<AppUser | null>(null);

export function SessionProvider({ user, children }: { user: AppUser; children: ReactNode }) {
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>;
}

export function useUser() {
  const u = useContext(Ctx);
  if (!u) throw new Error("useUser di luar SessionProvider");
  return u;
}
