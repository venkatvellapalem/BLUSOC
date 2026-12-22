"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function Commands({ children }: { children: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(children);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    setTimeout(() => setStatus("idle"), 2000);
  };
  return (
    <div className="commands">
      <pre tabIndex={0}>{children}</pre>
      <button type="button" onClick={copy}>
        {status === "copied" ? (
          <Check size={15} aria-hidden="true" />
        ) : (
          <Copy size={15} aria-hidden="true" />
        )}
        <span aria-live="polite">
          {{ idle: "Copy", copied: "Copied", failed: "Select and copy" }[status]}
        </span>
      </button>
    </div>
  );
}
