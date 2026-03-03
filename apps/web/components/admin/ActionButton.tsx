"use client";

import { useState } from "react";

interface ActionButtonProps {
  label: string;
  loadingLabel?: string;
  onClick: () => Promise<{ ok: boolean; message?: string; error?: string }>;
  onSuccess?: (data: Record<string, unknown>) => void;
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md";
  disabled?: boolean;
  confirmMessage?: string;
}

export function ActionButton({
  label,
  loadingLabel,
  onClick,
  onSuccess,
  variant = "primary",
  size = "sm",
  disabled = false,
  confirmMessage,
}: ActionButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setLoading(true);
    setError(null);
    try {
      const result = await onClick();
      if (!result.ok) {
        setError(result.error ?? result.message ?? "Request failed");
      } else {
        onSuccess?.(result as unknown as Record<string, unknown>);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  }

  const cls = [
    "admin-action-btn",
    `admin-action-btn--${variant}`,
    `admin-action-btn--${size}`,
    loading ? "admin-action-btn--loading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className="admin-action-btn-wrap">
      <button className={cls} disabled={disabled || loading} onClick={handleClick}>
        {loading ? (loadingLabel ?? "Working...") : label}
      </button>
      {error && <span className="admin-action-btn__error">{error}</span>}
    </span>
  );
}
