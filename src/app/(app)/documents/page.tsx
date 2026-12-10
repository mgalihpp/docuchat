import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Library } from "@/components/app/documents/library";
import { getSession } from "@/server/auth";

export const metadata = { title: "Dokumen · DocuChat" };

export default async function DocumentsPage() {
  const session = await getSession();
  if (session && !session.user.onboardedAt) redirect("/onboarding");
  return (
    <Suspense>
      <Library />
    </Suspense>
  );
}
