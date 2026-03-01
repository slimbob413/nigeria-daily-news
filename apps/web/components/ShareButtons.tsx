"use client";

interface ShareButtonsProps {
  url: string;
  title: string;
}

export function ShareButtons({ url, title }: ShareButtonsProps) {
  const encoded = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="share-buttons">
      <span className="share-buttons__label">Share:</span>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-btn share-btn--x"
        aria-label="Share on X"
      >
        X
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-btn share-btn--fb"
        aria-label="Share on Facebook"
      >
        FB
      </a>
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encoded}`}
        target="_blank"
        rel="noopener noreferrer"
        className="share-btn share-btn--wa"
        aria-label="Share on WhatsApp"
      >
        WA
      </a>
      <button
        className="share-btn share-btn--copy"
        onClick={() => {
          navigator.clipboard.writeText(url);
        }}
        aria-label="Copy link"
      >
        Copy
      </button>
    </div>
  );
}
