"use client";

import { useState } from "react";

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the selection-based copy for browsers that deny the Clipboard API.
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

export function CopyToClipboardButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const succeeded = await copyText(value);
    setCopied(succeeded);
    if (succeeded) window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      aria-label={copied ? "TeleLabel copied" : "Copy TeleLabel"}
      className="scene-detail__telelabel-copy"
      onClick={handleCopy}
      title={copied ? "Copied" : "Copy TeleLabel"}
      type="button"
    >
      {copied ? (
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="m4 10 4 4 8-8" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <rect x="7" y="7" width="9" height="10" rx="1.7" />
          <path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v7A1.5 1.5 0 0 0 5.5 14H7" />
        </svg>
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? "TeleLabel copied to clipboard" : ""}
      </span>
    </button>
  );
}
