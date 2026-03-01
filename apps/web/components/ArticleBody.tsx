interface ArticleBodyProps {
  body: string;
}

export function ArticleBody({ body }: ArticleBodyProps) {
  // Split on double newlines first (paragraph breaks), then single newlines
  const paragraphs = body
    .split(/\n\n+/)
    .flatMap((block) => block.split(/\n/))
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return (
    <div className="article-body">
      {paragraphs.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
    </div>
  );
}
