"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        password: form.get("password"),
      }),
    });

    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      setLoading(false);
      router.push("/admin/login?error=1");
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label className="login-label">
        Email
        <input
          type="email"
          name="email"
          required
          className="login-input"
          placeholder="editor@example.com"
          autoComplete="email"
        />
      </label>
      <label className="login-label">
        Password
        <input
          type="password"
          name="password"
          required
          className="login-input"
          placeholder="Password"
          autoComplete="current-password"
        />
      </label>
      <button type="submit" className="button login-button" disabled={loading}>
        {loading ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
