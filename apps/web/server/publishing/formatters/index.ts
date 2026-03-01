import type { ArticleInput, SocialPost } from "./types";

export type { ArticleInput, SocialPost } from "./types";

export { formatForFacebook } from "./facebook";
export { formatForInstagram } from "./instagram";
export { formatForLinkedIn } from "./linkedin";
export { formatForTikTok } from "./tiktok";
export { formatForTwitter, formatTwitterThread } from "./twitter";

import { formatForFacebook } from "./facebook";
import { formatForInstagram } from "./instagram";
import { formatForLinkedIn } from "./linkedin";
import { formatForTikTok } from "./tiktok";
import { formatForTwitter } from "./twitter";

export function formatForAllPlatforms(article: ArticleInput): SocialPost[] {
  return [
    formatForTwitter(article),
    formatForFacebook(article),
    formatForInstagram(article),
    formatForLinkedIn(article),
    formatForTikTok(article),
  ];
}
