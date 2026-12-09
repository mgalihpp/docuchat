import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { createCaller } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";

/** Caller langsung untuk Server Component (tanpa HTTP). */
export const api = createCaller(
  cache(async () => createTRPCContext({ headers: await headers() })),
);
