# Nigeria Daily News 🇳🇬

A modern, responsive news platform showcasing Nigerian news with professional visual design and smooth user experience. Enhanced with SuperClaude workflow for superior development practices and Figma-quality visual implementation.

## 🚀 Quick Start

```bash
# Start local development server
python3 -m http.server 8000

# Visit in browser
open http://localhost:8000
```

## 📱 Features

### Current Implementation
- **Responsive Design**: Mobile-first approach with fluid layouts
- **Category Filtering**: Dynamic news filtering by politics, business, sports, etc.
- **Service Architecture**: Clean separation with MockNewsService, NewsRenderer, ErrorHandler
- **Local Images**: Self-hosted placeholder system (no external dependencies)
- **Mobile Navigation**: Hamburger menu with smooth animations

### Visual Enhancements (SuperClaude Workflow)
- **Nigerian Brand Identity**: Green-white-green color scheme with cultural elements
- **Professional Typography**: Custom font stack optimized for readability
- **Advanced Animations**: 60fps smooth transitions and micro-interactions
- **Superior Image System**: Real Nigerian news photography
- **Modern Card Design**: Elevated styling matching Figma design patterns

## 📁 Project Structure

```
News/
├── css/
│   ├── styles.css          # Main styles with CSS custom properties
│   ├── components.css      # Component-specific styles
│   └── animations.css      # Animations and transitions
├── js/
│   ├── app.js             # Main application entry point
│   ├── components/        # Reusable UI components
│   │   ├── Navigation.js
│   │   ├── NewsCard.js
│   │   ├── Search.js
│   │   ├── Modal.js
│   │   ├── ThemeToggle.js
│   │   ├── ReadingProgress.js
│   │   ├── FontControls.js
│   │   ├── Toast.js
│   │   └── InfiniteScroll.js
│   ├── services/          # Business logic and data management
│   │   ├── NewsService.js
│   │   └── StorageService.js
│   ├── utils/             # Utility functions and helpers
│   │   ├── helpers.js
│   │   └── ScrollReveal.js
│   └── data/              # Mock data and configurations
│       └── newsData.js
├── images/
│   └── icons/             # PWA icons and assets
├── index.html             # Main HTML file
├── manifest.json          # PWA manifest
├── sw.js                  # Service worker
└── README.md
```

## 🛠 Technology Stack

### Frontend
- **HTML5**: Semantic markup with accessibility features
- **CSS3**: Modern CSS with custom properties, grid, and flexbox
- **JavaScript ES6+**: Modular architecture with classes and modules
- **Progressive Web App**: Service workers, manifest, and offline support

### Design System
- **Typography**: Inter font family with responsive scaling
- **Color System**: CSS custom properties with dark mode support
- **Component Library**: Modular, reusable components
- **Animation System**: CSS animations with intersection observer
- **Responsive Design**: Mobile-first with breakpoint optimization

### Development Features
- **Module System**: ES6 imports/exports
- **Component Architecture**: Class-based components with lifecycle management
- **State Management**: Centralized application state
- **Error Boundaries**: Comprehensive error handling
- **Performance Monitoring**: Built-in performance tracking

## 🎨 Design System

### Color Palette
```css
/* Brand Colors */
--brand-blue: #1e40af
--brand-dark: #1e293b
--nigeria-green: #008751
--nigeria-white: #ffffff

/* Theme Colors (Auto-switching) */
--bg-primary: #ffffff / #0f172a
--bg-secondary: #f9fafb / #1e293b
--text-primary: #111827 / #f9fafb
--text-secondary: #6b7280 / #e5e7eb
```

### Typography Scale
```css
--font-size-xs: 0.75rem
--font-size-sm: 0.875rem
--font-size-base: 1rem
--font-size-lg: 1.125rem
--font-size-xl: 1.25rem
--font-size-2xl: 1.5rem
--font-size-3xl: 1.875rem
--font-size-4xl: 2.25rem
```

### Component Classes
- `.btn` - Button components with variants
- `.card` - Card containers with hover effects
- `.badge` - Category and status indicators
- `.modal` - Modal dialogs and overlays
- `.toast` - Notification components
- `.skeleton` - Loading state placeholders

## 📱 Progressive Web App Features

### Installation
- **Installable**: Add to home screen on mobile and desktop
- **Splash Screen**: Custom splash screen with branding
- **App Icons**: Multiple icon sizes for different devices
- **Shortcuts**: Quick access to popular news categories

### Offline Support
- **Cache Strategy**: Static resources cached on install
- **Dynamic Caching**: News content cached for offline reading
- **Background Sync**: Queue actions when offline
- **Offline Page**: Custom offline experience

### Performance
- **Service Worker**: Advanced caching and background sync
- **Lazy Loading**: Images and content loaded on demand
- **Code Splitting**: Modular JavaScript loading
- **Critical Path**: Optimized critical resource loading

## 🔧 Setup and Installation

1. **Clone or download the project**
   ```bash
   # Navigate to the project directory
   cd News
   ```

2. **Serve the application**
   ```bash
   # Using Python (Python 3)
   python -m http.server 8000
   
   # Using Node.js (if you have http-server installed)
   npx http-server . -p 8000
   
   # Using PHP
   php -S localhost:8000
   ```

3. **Open in browser**
   ```
   http://localhost:8000
   ```

4. **Install as PWA** (optional)
   - Click the install button in supported browsers
   - Or use browser menu "Install Nigeria Daily News"

## 🎯 Component Usage

### Navigation Component
```javascript
import { Navigation } from './components/Navigation.js';

const nav = new Navigation({
  onCategoryChange: (category) => {
    // Handle category change
  }
});
```

### News Card Component
```javascript
import { NewsCard } from './components/NewsCard.js';

// Create a news card
const card = NewsCard.create(article, {
  isSaved: false
});

// Create featured card
const featured = NewsCard.createFeatured(article);
```

### Search Component
```javascript
import { Search } from './components/Search.js';

const search = new Search({
  onSearch: (query) => handleSearch(query),
  getSuggestions: (query) => getSearchSuggestions(query)
});
```

### Theme Toggle
```javascript
import { ThemeToggle } from './components/ThemeToggle.js';

const themeToggle = new ThemeToggle({
  onChange: (theme) => {
    console.log('Theme changed to:', theme);
  }
});
```

### Modal System
```javascript
import { Modal } from './components/Modal.js';

// Show article modal
const modal = Modal.createArticleModal(article);

// Show confirmation
const confirmed = await Modal.confirm({
  title: 'Delete Article',
  message: 'Are you sure you want to delete this article?'
});
```

## 🔧 Customization

### Adding New Components
1. Create component file in `js/components/`
2. Follow the established class-based pattern
3. Export the component class
4. Import and initialize in `app.js`

### Extending the Theme System
1. Add new CSS custom properties in `css/styles.css`
2. Update the theme toggle component if needed
3. Add theme-specific styles in components

### Adding New News Categories
1. Update `newsData.js` with new category data
2. Add category-specific styling in `components.css`
3. Update navigation and filter components

## 📊 Performance Metrics

### Core Web Vitals
- **LCP (Largest Contentful Paint)**: < 2.5s
- **FID (First Input Delay)**: < 100ms
- **CLS (Cumulative Layout Shift)**: < 0.1

### Performance Features
- **Image Optimization**: Lazy loading with placeholder
- **Code Splitting**: Modular JavaScript architecture
- **Caching Strategy**: Multi-layer caching system
- **Bundle Size**: Optimized asset delivery

## 🌐 Browser Support

### Modern Browsers
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

### Progressive Enhancement
- Graceful degradation for older browsers
- Polyfills for missing features
- Alternative implementations for unsupported APIs

## 📝 Contributing

### Development Guidelines
1. Follow the established modular architecture
2. Use semantic HTML and accessible markup
3. Implement responsive design patterns
4. Add comprehensive error handling
5. Include loading states and user feedback
6. Write clean, documented code

### Code Style
- Use ES6+ features consistently
- Follow component-based architecture
- Implement proper error boundaries
- Use CSS custom properties for theming
- Add ARIA labels for accessibility

## 🚀 Deployment

### Production Build
1. Minify CSS and JavaScript files
2. Optimize images and assets
3. Configure proper caching headers
4. Set up HTTPS for PWA features
5. Test offline functionality

### CDN Configuration
- Serve static assets from CDN
- Configure proper cache control headers
- Enable compression (gzip/brotli)
- Set up service worker updates

## 📄 License

This project is created for educational and demonstration purposes. Feel free to use and modify as needed.

## 🤝 Support

For questions or issues:
1. Check the browser console for error messages
2. Verify all files are properly served
3. Test in multiple browsers
4. Check network connectivity for external resources

---

**Nigeria Daily News** - Built with modern web technologies and Nigerian pride 🇳🇬