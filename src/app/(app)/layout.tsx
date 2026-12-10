import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { SessionProvider } from "@/components/app/session";
import { getSession, isAdmin } from "@/server/auth";
import { db } from "@/server/db";
import { account } from "@/server/db/schema";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { user } = session;
  const accounts = await db
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, user.id));

  return (
    <SessionProvider
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image ?? null,
        isAdmin: isAdmin(user.email),
        hasPassword: accounts.some((a) => a.providerId === "credential"),
      }}
    >
      <div className="app flex min-h-dvh flex-1 flex-col bg-white text-zinc-900">{children}</div>
    </SessionProvider>
  );
}
