"use client";

import { useState } from "react";

/** A shell command with a copy button; without clipboard access the command stays selectable. */
export function CopyCommand({ label, command, copy, copied }: { label: string; command: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command);
      setDone(true);
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      setDone(false);
    }
  }
  return <div className="fsf-install">
    <span className="section-label">{label}</span>
    <code>{command}</code>
    <button type="button" onClick={copyCommand} aria-live="polite">{done ? copied : copy}</button>
  </div>;
}
