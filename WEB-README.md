# 5-Minute Challenge - Web Version

## 🌐 **Web App Features**

The web version provides the **exact same functionality** as the desktop app but runs in any modern browser:

### ✅ **Full Feature Parity**
- **5-minute timer** with precise countdown
- **Image slideshow** with user-selected files  
- **4 distinct states** with audio/visual feedback
- **Perfect "fap" sound** using Web Audio API
- **Pause/Resume functionality**
- **Volume control**
- **Keyboard shortcuts** (spacebar)

### 🆕 **Web-Specific Enhancements**
- **HTML5 File API** for drag-and-drop image selection
- **Progressive Web App** (PWA) - can be "installed" from browser
- **Responsive design** - works on desktop, tablet, mobile
- **No download required** - instant access via URL
- **Cross-platform** - works on any OS with browser

## 🚀 **Quick Start**

### Local Testing
```bash
# Start local web server
npm run web

# Open browser to http://localhost:8080
```

### AWS Deployment
```bash
# Get deployment instructions
npm run web-deploy

# Follow the printed AWS setup steps
```

## 📱 **Usage**

1. **Open in browser** (Chrome, Firefox, Safari, Edge)
2. **Select images** using the file picker
3. **Start challenge** - identical to desktop version
4. **Install as PWA** (optional) via browser's "Install" option

## 🔧 **Technical Differences**

| Feature | Desktop (Electron) | Web (Browser) |
|---------|-------------------|---------------|
| Image Selection | OS file dialog | HTML file input |
| Storage | File system paths | Blob URLs |
| Audio | Web Audio API | Web Audio API |
| Installation | Native installer | PWA installation |
| Offline | Full offline | Cache-dependent |

## 🌍 **Deployment Options**

### **Static Hosting**
- **AWS S3 + CloudFront**
- **Netlify** 
- **Vercel**
- **GitHub Pages**
- **Firebase Hosting**

### **CDN Benefits**
- Global performance
- HTTPS by default
- Automatic caching
- Easy custom domains

## 📋 **AWS S3 Deployment Steps**

1. **Create S3 bucket**:
   ```bash
   aws s3 mb s3://your-5min-challenge-bucket
   ```

2. **Enable static hosting**:
   ```bash
   aws s3 website s3://your-5min-challenge-bucket --index-document index.html
   ```

3. **Upload files**:
   ```bash
   aws s3 sync ./web s3://your-5min-challenge-bucket --delete
   ```

4. **Set permissions**:
   ```bash
   aws s3api put-bucket-policy --bucket your-5min-challenge-bucket --policy file://bucket-policy.json
   ```

5. **Access at**: `http://your-5min-challenge-bucket.s3-website-us-east-1.amazonaws.com`

## 🔒 **HTTPS Setup (Recommended)**

For production, set up **CloudFront distribution**:
- Point to S3 bucket origin
- Enable HTTPS redirect
- Add custom domain via Route 53
- Get free SSL via Certificate Manager

## 📊 **Browser Compatibility**

| Browser | Support | Notes |
|---------|---------|-------|
| Chrome 60+ | ✅ Full | Best performance |
| Firefox 55+ | ✅ Full | Excellent support |
| Safari 11+ | ✅ Full | Works great |
| Edge 79+ | ✅ Full | Chromium-based |
| Mobile Safari | ✅ Full | Touch-friendly |
| Chrome Mobile | ✅ Full | PWA install |

## 🎯 **Performance**

- **Instant loading** with proper caching
- **Smooth animations** at 60fps
- **Precise timing** (±100ms accuracy)
- **Low bandwidth** usage
- **Offline capable** (with PWA caching)

## 🔧 **Development**

The web version uses identical core logic with web-compatible adaptations:

```javascript
// Same classes, web-adapted:
WebImageManager    // Uses File API + Blob URLs
WebTimerController // Identical timing logic  
WebStateManager    // Identical state logic
WebAudioPlayer     // Same audio generation
```

## 🆚 **Desktop vs Web**

**Choose Desktop when**:
- Maximum performance needed
- Offline-first usage
- OS integration preferred
- Large local image collections

**Choose Web when**:
- Easy sharing/distribution
- No installation barriers  
- Cross-platform compatibility
- Remote access needed
- Quick testing/demos

Both versions provide identical core functionality - pick based on deployment preferences!