import type { inferRouterOutputs } from "@trpc/server";

import type { AppRouter } from "@/server/api/root";

export type Outputs = inferRouterOutputs<AppRouter>;
export type Doc = Outputs["document"]["list"][number];
export type Folder = Outputs["folder"]["list"][number];
export type FolderColor = Folder["color"];

export const FOLDER_DOT: Record<FolderColor, string> = {
  indigo: "bg-indigo-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
  sky: "bg-sky-500",
  zinc: "bg-zinc-500",
};
export const FOLDER_COLORS = Object.keys(FOLDER_DOT) as FolderColor[];

export type DocState = "ready" | "busy" | "failed";
export const docState = (d: Pick<Doc, "status">): DocState =>
  d.status === "ready" ? "ready" : d.status === "failed" ? "failed" : "busy";
