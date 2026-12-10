import { Suspense } from "react";

import { SettingsScreen } from "./settings-screen";

export const metadata = { title: "Pengaturan · DocuChat" };

export default function SettingsPage() {
  return (
    <Suspense>
      <SettingsScreen />
    </Suspense>
  );
}
