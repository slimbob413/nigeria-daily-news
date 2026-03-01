export interface SocialPost {
  platform: string;
  content: string;
  hashtags: string[];
  characterCount: number;
}

export interface ArticleInput {
  headline: string;
  excerpt: string;
  dek: string;
  body: string;
  url: string;
  xThread?: string[];
  tiktokScript?: string;
  tiktokCaption?: string;
}
