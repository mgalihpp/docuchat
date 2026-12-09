import { Chat } from "@/components/chat";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ doc?: string; c?: string }>;
}) {
  const { doc, c } = await searchParams;
  return <Chat documentId={doc} conversationId={c} />;
}
