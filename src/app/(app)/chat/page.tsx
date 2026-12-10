import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ChatView } from "@/components/app/chat/chat-view";
import { getSession } from "@/server/auth";

export const metadata = { title: "Chat · DocuChat" };

export default async function ChatPage() {
  const session = await getSession();
  if (session && !session.user.onboardedAt) redirect("/onboarding");
  return (
    <Suspense>
      <ChatView />
    </Suspense>
  );
}
