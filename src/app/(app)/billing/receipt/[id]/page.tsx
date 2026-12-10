import { Receipt } from "./receipt";

export const metadata = { title: "Bukti pembayaran · DocuChat" };

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Receipt id={id} />;
}
