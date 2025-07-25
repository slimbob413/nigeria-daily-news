# 🇳🇬 Nigeria Daily News Website

A modern, responsive news aggregation website built with vanilla HTML, CSS, and JavaScript, featuring professional design and comprehensive functionality.

\![Website Preview](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)
\![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
\![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
\![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
\![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)

## ✨ Features

### 🎨 **Modern Design**
- Professional, clean layout with premium visual elements
- Glass morphism effects and subtle animations
- Responsive design optimized for all devices
- Mobile-first approach with perfect tablet/desktop scaling

### 📰 **Content Management**
- Dynamic featured articles with hero layout
- Category-based article filtering (Politics, Business, Sports, Technology, Entertainment, Health)
- Advanced search functionality with real-time suggestions
- "Load More" pagination with infinite scroll support

### 🔍 **User Experience**
- Fast search with autocomplete suggestions
- Smooth category filtering
- Professional card-based article layout
- Social sharing functionality
- Newsletter subscription integration

### 📱 **Responsive Features**  
- Mobile hamburger menu
- Touch-friendly interactions
- Responsive image handling
- Optimized typography scaling

## 🚀 Quick Setup

### Option 1: Python Server (Recommended)
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/nigeria-daily-news.git
cd nigeria-daily-news

# Start local server
python3 -m http.server 8000

# Open in browser
open http://localhost:8000
```

### Option 2: Node.js Server
```bash
# Install http-server globally
npm install -g http-server

# Start server
http-server -p 8000

# Open in browser
open http://localhost:8000
```

### Option 3: PHP Server
```bash
# If you have PHP installed
php -S localhost:8000

# Open in browser
open http://localhost:8000
```

## 📁 Project Structure

```
nigeria-daily-news/
├── index.html              # Main homepage
├── article.html            # Individual article page
├── css/
│   ├── styles.css          # Core styles and layout
│   ├── components.css      # Reusable components
│   ├── landing-template-1.css  # Homepage specific styles
│   ├── article-page.css    # Article page styles
│   ├── sidebar.css         # Sidebar components
│   ├── premium-visual.css  # Visual enhancements
│   ├── premium-typography.css  # Typography system
│   └── ...more CSS files
├── js/
│   ├── app.js             # Main application logic
│   ├── article.js         # Article page functionality
│   ├── services/
│   │   ├── MockNewsService.js   # Mock data service
│   │   ├── NewsRenderer.js      # UI rendering
│   │   └── ImageLoader.js       # Image optimization
│   ├── utils/
│   │   ├── ErrorHandler.js      # Error management
│   │   ├── LoadingManager.js    # Loading states
│   │   └── ScrollAnimations.js  # Scroll effects
│   └── data/
│       └── nigeriaNews.js       # Mock news data
├── images/                 # Placeholder images
├── README.md              # This file
└── .gitignore            # Git ignore rules
```

## 🛠️ Technology Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Styling**: Tailwind CSS + Custom CSS
- **Architecture**: Modular JavaScript with service layers
- **Data**: Mock JSON data (ready for backend integration)
- **Icons**: SVG icons and emoji
- **Fonts**: Inter (body), Playfair Display (headings)

## 📊 Current Features Status

| Feature | Status | Description |
|---------|--------|-------------|
| Homepage Layout | ✅ Complete | Responsive grid with hero section |
| Article Pages | ✅ Complete | Full article reading experience |
| Navigation | ✅ Complete | Category filtering + active states |
| Search | ✅ Complete | Real-time search with suggestions |
| Mobile Menu | ✅ Complete | Hamburger menu with full navigation |
| Sidebar | ✅ Complete | Most viewed, trending, newsletter |
| Footer | ✅ Complete | Professional 4-column layout |
| Load More | ✅ Complete | Pagination with infinite scroll |
| Social Sharing | ✅ Complete | Facebook, Twitter, WhatsApp, Copy |
| Responsive Design | ✅ Complete | Mobile, tablet, desktop optimized |

## 🎯 Usage Instructions

### For Development
1. **Local Testing**: Use any local server (Python, Node.js, PHP)
2. **Live Editing**: Modify CSS/JS files and refresh browser
3. **Adding Content**: Update `js/data/nigeriaNews.js` with new articles
4. **Customizing**: Modify CSS custom properties in `css/styles.css`

### For Deployment
1. **Static Hosting**: Upload to Netlify, Vercel, or GitHub Pages
2. **Traditional Hosting**: Upload to any web server
3. **CDN**: All assets are self-contained (except Tailwind CDN)

## 🔧 Customization

### Adding New Articles
Edit `js/data/nigeriaNews.js`:
```javascript
{
  id: 'new-article-id',
  title: 'Your Article Title',
  excerpt: 'Article summary...',
  category: 'politics', // politics, business, sports, technology, entertainment, health
  image: 'path/to/image.jpg',
  publishedAt: '2024-01-01T10:00:00Z',
  // ... more fields
}
```

### Changing Colors
Edit CSS custom properties in `css/styles.css`:
```css
:root {
  --brand-primary: #1e40af;    /* Main blue */
  --brand-secondary: #10b981;   /* Green accent */
  --nigeria-green: #008751;     /* Nigeria flag green */
  /* ... more colors */
}
```

### Modifying Layout
- **Grid Columns**: Edit `.articles-grid` in `css/landing-template-1.css`
- **Sidebar Width**: Modify `.main-content-grid` grid template
- **Breakpoints**: Adjust media queries in respective CSS files

## 🚀 Backend Integration Ready

The website is architected for easy backend integration:

### API Endpoints Needed
```javascript
GET /api/articles              // Get articles with pagination
GET /api/articles/:id          // Get single article
GET /api/articles/featured     // Get featured articles
GET /api/articles/search?q=    // Search articles
GET /api/categories           // Get article categories
POST /api/newsletter          // Newsletter subscription
```

### Data Structure Expected
The MockNewsService shows the expected JSON structure for all API responses.

## 📱 Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+
- ✅ Mobile Safari (iOS 14+)
- ✅ Chrome Mobile (Android 10+)

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -am 'Add new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Open a Pull Request

## 📞 Support

For support or questions:
- 📧 Email: [your-email@domain.com]
- 🐛 Issues: Open a GitHub issue
- 💬 Discussions: Use GitHub Discussions

## 🎉 Acknowledgments

- Built with ❤️ for Nigeria's news ecosystem
- Inspired by modern news website designs
- Optimized for fast loading and great UX

---

**⭐ Star this repository if you find it useful\!**
EOF < /dev/null