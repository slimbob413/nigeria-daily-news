"use client";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="admin-error-banner">
      <span className="admin-error-banner__msg">{message}</span>
      {onRetry && (
        <button className="admin-error-banner__retry" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
