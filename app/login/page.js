"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Icon from "@/components/Icon";

export default function LoginPage() {
  const router = useRouter();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [keep, setKeep] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    try {
      const stored = localStorage.getItem("winera_user");
      if (stored) {
        const u = JSON.parse(stored);
        if (u && u.id) {
          router.replace("/dashboard");
          return;
        }
      }
    } catch {}
  }, [router]);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setError("");

    if (!loginId.trim()) {
      setError("Please enter your login ID.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          login: loginId.trim(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Login ID or password is wrong.");
        setLoading(false);
        return;
      }

      // Store logged-in user in localStorage and cookie
      if (typeof window !== "undefined") {
        localStorage.setItem("winera_user", JSON.stringify(data.user));
        if (keep) {
          document.cookie = `winera_user=${encodeURIComponent(
            JSON.stringify(data.user)
          )}; path=/; max-age=2592000`;
        } else {
          document.cookie = `winera_user=${encodeURIComponent(
            JSON.stringify(data.user)
          )}; path=/`;
        }
      }

      // Redirect to Dashboard
      router.push("/dashboard");
    } catch (err) {
      setError("Unable to connect to server. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      {/* Top Header */}
      <header className="top">
        <Link className="brand" href="/login">
          <span className="bm">W</span>
          <span>
            winera
            <small>order desk</small>
          </span>
        </Link>
      </header>

      {/* Main Login Gate Card */}
      <div className="gate">
        <span className="eyebrow">Winera Order Desk</span>
        <h1>Log in</h1>
        <p>Use the login ID and password your admin gave you.</p>

        <form onSubmit={handleLogin} className="lform" autoComplete="on">
          <label className="f" htmlFor="lg-id">
            Login ID
            <input
              id="lg-id"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              required
              placeholder="e.g. admin or ashah"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              disabled={loading}
            />
          </label>

          <label className="f" htmlFor="lg-pw">
            Password
            <input
              id="lg-pw"
              type="password"
              autoComplete="current-password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </label>

          <label className="chk">
            <input
              type="checkbox"
              id="lg-keep"
              checked={keep}
              onChange={(e) => setKeep(e.target.checked)}
              disabled={loading}
            />
            Keep me logged in on this device
          </label>

          {error ? (
            <p className="lerr" id="lgErr" role="alert">
              <Icon name="other" size={14} />
              {error}
            </p>
          ) : (
            <div className="min-h-[18px]" />
          )}

          <div>
            <button
              className="btn dark w-full justify-center py-3 text-[14px] font-bold"
              type="submit"
              disabled={loading}
            >
              <Icon name="key" size={16} />
              {loading ? "Signing in..." : "Log in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
