import { notFound } from "next/navigation";

import { getSession, isAdmin } from "@/server/auth";

import { AdminScreen } from "./admin-screen";

export const metadata = { title: "Tim internal · DocuChat" };

export default async function AdminPage() {
  const session = await getSession();
  if (!session || !isAdmin(session.user.email)) notFound();
  return <AdminScreen />;
}
