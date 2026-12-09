import { DocumentList } from "@/components/document-list";
import { UploadButton } from "@/components/upload-button";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dokumen Saya</h1>
        <UploadButton />
      </div>
      <DocumentList />
    </div>
  );
}
