"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { useRouter } from "next/navigation";

export function PlaidLinkButton() {
  const router = useRouter();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "linking" | "error">("idle");

  useEffect(() => {
    fetch("/api/plaid/create-link-token", { method: "POST" })
      .then((res) => res.json())
      .then((data) => setLinkToken(data.link_token ?? null))
      .catch(() => setStatus("error"));
  }, []);

  const onSuccess = useCallback(
    async (public_token: string | null) => {
      if (!public_token) {
        setStatus("error");
        return;
      }
      setStatus("linking");
      try {
        const res = await fetch("/api/plaid/exchange-public-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ public_token }),
        });
        if (!res.ok) throw new Error("exchange failed");
        router.refresh();
      } catch {
        setStatus("error");
      }
    },
    [router]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken ?? "",
    onSuccess,
  });

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        onClick={() => open()}
        disabled={!ready || !linkToken || status === "linking"}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === "linking" ? "Linking account…" : "Connect a bank account"}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-600">Something went wrong connecting your bank. Please try again.</p>
      )}
    </div>
  );
}
