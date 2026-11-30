"use client";

import { useState } from "react";
import "@/styles/modals.css";

export default function ChpwModal({ user, onClose, onSave }) {
  const [oldPw, setOldPw] = useState("");
  const [newPw1, setNewPw1] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (newPw1.length < 6) {
      setError("New password needs at least 6 characters.");
      return;
    }
    if (newPw1 !== newPw2) {
      setError("The two new passwords don't match.");
      return;
    }

    setSaving(true);
    try {
      if (onSave) {
        await onSave({ oldPw, newPw: newPw1 });
      }
      setSuccess(true);
      setTimeout(() => {
        if (onClose) onClose();
      }, 900);
    } catch (err) {
      setError(err?.message || "Failed to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ov" onClick={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <form onSubmit={handleSubmit}>
          <div className="mh">
            <span className="mnum">{user?.login || user?.email || "admin"}</span>
            <h2>Change password</h2>
            <p>For {user?.name || "You"}. You stay logged in on this device.</p>
          </div>

          <div className="mb">
            <label className="f" htmlFor="cp-old">
              Current password
              <input
                id="cp-old"
                type="password"
                required
                autoComplete="current-password"
                value={oldPw}
                onChange={(e) => setOldPw(e.target.value)}
                placeholder="Enter current password"
              />
            </label>

            <div className="g2">
              <label className="f" htmlFor="cp-new">
                New password (min 6)
                <input
                  id="cp-new"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={newPw1}
                  onChange={(e) => setNewPw1(e.target.value)}
                  placeholder="At least 6 characters"
                />
              </label>

              <label className="f" htmlFor="cp-new2">
                Confirm new password
                <input
                  id="cp-new2"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={newPw2}
                  onChange={(e) => setNewPw2(e.target.value)}
                  placeholder="Repeat new password"
                />
              </label>
            </div>

            {error && (
              <p className="lerr text-rose-600 text-xs font-semibold mt-1" id="cpErr" role="alert">
                {error}
              </p>
            )}

            {success && (
              <p className="text-emerald-600 text-xs font-semibold mt-1" role="status">
                Password changed successfully!
              </p>
            )}
          </div>

          <div className="mf">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn dark" disabled={saving}>
              {saving ? "Saving..." : "Change password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
