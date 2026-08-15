"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SyncButton() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);

  return (
    <button
      onClick={async () => {
        setSyncing(true);
        try {
          await fetch("/api/plaid/sync-transactions", { method: "POST" });
          router.refresh();
        } finally {
          setSyncing(false);
        }
      }}
      disabled={syncing}
      className="rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-[color:var(--viz-primary-ink)] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/5"
    >
      {syncing ? "Syncing…" : "Sync transactions"}
    </button>
  );
}
