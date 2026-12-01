"use client";

import { useState } from "react";
import { generateClientUpdate } from "@/lib/helpers";

export function ClientUpdateModal({ order = {}, canNotes = true, onLogSent, onClose }) {
  const [text, setText] = useState(() => generateClientUpdate(order));
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
      return true;
    } catch {
      alert("Failed to copy. Please manually select and copy the text.");
      return false;
    }
  };

  const handleCopyAndLog = async () => {
    await handleCopy();
    if (onLogSent) {
      await onLogSent("Status update shared with client:\n" + text);
    }
    onClose();
  };

  return (
    <div className="ov" onClick={(e) => e.target.classList.contains("ov") && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="mh">
          <span className="mnum">{order?.orderNo || "CLIENT UPDATE"}</span>
          <h2>Client update</h2>
          <p>
            The same status message for everyone on the team. Edit if needed, then copy and send
            on WhatsApp or email.
          </p>
        </div>

        <div className="mb">
          <textarea
            rows={14}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Client update message"
          />
          <p className="hint">
            Built from the signed steps. If something looks wrong, fix the step first so the file
            stays correct.
          </p>
        </div>

        <div className="mf">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn" onClick={handleCopy}>
            {copied ? "Copied!" : "Copy only"}
          </button>
          {canNotes && (
            <button type="button" className="btn primary" onClick={handleCopyAndLog}>
              Copy &amp; log as sent
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
