"""
social/ — Twitter/X Publishing & Engagement Module
(Merged from the Blog/NaijaPulseBot project)

This module adds social media distribution capabilities to the News platform:

- twitter.py        Core utilities: Twitter/X API (Grok + native Tweepy), DALL-E image
                     generation, SEO blog post generation, GitHub Pages publishing,
                     sentiment analysis, state management, metrics logging
- twitter_native.py Native Tweepy-based Twitter API (alternative to Grok)
- agent.py          Main agent cycle: fetch news → generate content → publish blog → post thread
- engagement.py     Auto-reply bot: classifies mentions, generates AI responses
- healthcheck.py    Docker healthcheck for state freshness

Usage:
    from social.agent import run_agent_cycle
    from social.engagement import run_engagement_bot

Environment variables required (see .env.example):
    OPENAI_KEY, WORLD_NEWS_KEY, GROK_API_KEY (or TWITTER_API_* for native),
    GITHUB_TOKEN, GITHUB_REPO_PATH, BLOG_BASE_URL
    Optional: ENABLE_X_TRENDS, ENABLE_ENGAGEMENT_BOT, DRY_RUN
"""
