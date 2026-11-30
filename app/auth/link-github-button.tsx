"use client";

import { useState } from "react";
import { authClient } from "../../lib/auth-client";

export default function LinkGitHubButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function linkGitHub() {
    setPending(true);
    setError("");
    try {
      // Linking uses the existing authenticated session; it does not create a new user.
      const result = await authClient.linkSocial({ provider: "github", callbackURL: "/dashboard" });
      if (result.error) {
        setError("Chưa liên kết được GitHub. Hãy đăng nhập lại và thử lại.");
        setPending(false);
      }
    } catch {
      setError("Không kết nối được GitHub. Hãy thử lại.");
      setPending(false);
    }
  }

  return (
    <div className="space-y-1">
      <button type="button" onClick={linkGitHub} disabled={pending}
        className="rounded text-sm font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
        {pending ? "Đang mở GitHub…" : "Liên kết GitHub"}
      </button>
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
