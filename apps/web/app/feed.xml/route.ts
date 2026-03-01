import { ensureSeedData, getPlatformRuntime } from "../../lib/server";

export const dynamic = "force-dynamic";

function escapeXml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET() {
  await ensureSeedData();
  const { env, store } = getPlatformRuntime();
  const baseUrl = env.APP_BASE_URL;
  const articles = await store.listPublishedArticles();

  const items = articles.slice(0, 50).map((article) => {
    const url = `${baseUrl}/articles/${article.slug}`;
    const pubDate = new Date(article.publishedAt).toUTCString();
    const imageTag = article.imageUrl
      ? `\n      <media:content url="${escapeXml(article.imageUrl)}" medium="image" />`
      : "";
    return `    <item>
      <title><![CDATA[${article.headline}]]></title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description><![CDATA[${article.excerpt}]]></description>
      <pubDate>${pubDate}</pubDate>
      <category>${article.category ?? "general"}</category>${imageTag}
    </item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Nigeria Daily Newsroom</title>
    <link>${baseUrl}</link>
    <description>Nigerian news rewritten for clarity. AI-powered, fact-grounded stories.</description>
    <language>en-ng</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/feed.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=600",
    },
  });
}
