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
      className="ledger-button disabled:cursor-not-allowed disabled:opacity-50"
    >
      {syncing ? "Syncing…" : "Sync transactions"}
    </button>
  );
}
