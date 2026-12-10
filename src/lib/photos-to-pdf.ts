import { PDFDocument } from "pdf-lib";

const MAX_SIDE = 1800;

/** Perkecil & ubah ke JPEG supaya bisa disematkan pdf-lib (hanya terima JPG/PNG). */
async function toJpeg(src: Blob): Promise<Uint8Array> {
  const bmp = await createImageBitmap(src);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob>((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Foto tidak bisa diproses"))), "image/jpeg", 0.85),
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/** Gabungkan foto halaman jadi satu PDF, satu foto per halaman selebar A4. */
export async function photosToPdf(photos: Blob[], name: string): Promise<File> {
  const pdf = await PDFDocument.create();
  for (const p of photos) {
    const img = await pdf.embedJpg(await toJpeg(p));
    const w = 595;
    const h = (img.height / img.width) * w;
    pdf.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  }
  const bytes = await pdf.save();
  return new File([bytes.slice()], name, { type: "application/pdf" });
}
