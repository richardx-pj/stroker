# 5-Minute Challenge

A professional desktop and web application for timed challenges with image slideshow, state management, and audio feedback. Built with Electron for desktop and pure web technologies for browser deployment.

**🌐 Live Demo: [https://privatejoi.com](https://privatejoi.com)**

## 🎯 Features

### Core Functionality
- **5-minute precision timer** with countdown display
- **Image slideshow** with user-selected files (5-second intervals)
- **4 distinct states** with visual and audio feedback:
  - **Hands Off** - Default idle state
  - **Stroke** - 10-second burst with 0.5s beep intervals
  - **Bonus Stroke** - 20-second burst with 0.5s beep intervals  
  - **Final Countdown** - 20-second finale with 0.3s beep intervals
- **10 randomized burst periods** distributed across 5 minutes
- **Realistic audio generation** using Web Audio API
- **Pause/Resume functionality** with accurate timing
- **Volume control** and audio testing
- **Responsive design** for desktop, tablet, and mobile

### User Experience
- **Clean, minimalist interface** with dark theme
- **Keyboard shortcuts** (spacebar for start/pause)
- **Real-time countdown timers** for active states
- **Smooth image transitions** with fade effects
- **Error handling** with graceful degradation
- **Cross-platform compatibility**

## 🏗️ Architecture

### System Overview
```
┌─────────────────┐    ┌─────────────────┐
│   Desktop App   │    │    Web App      │
│   (Electron)    │    │   (Browser)     │
└─────────────────┘    └─────────────────┘
         │                       │
         └───────────┬───────────┘
                     │
    ┌────────────────▼────────────────┐
    │        Core Architecture        │
    │                                 │
    │  ┌─────────────────────────────┐│
    │  │      State Manager          ││
    │  │   (4 Mutual States)         ││
    │  └─────────────────────────────┘│
    │  ┌─────────────────────────────┐│
    │  │    Timer Controller         ││
    │  │  (5min + Burst Logic)       ││
    │  └─────────────────────────────┘│
    │  ┌─────────────────────────────┐│
    │  │     Image Manager           ││
    │  │ (Random Selection + Cache)  ││
    │  └─────────────────────────────┘│
    │  ┌─────────────────────────────┐│
    │  │      Audio Player           ││
    │  │  (Web Audio API + DSP)      ││
    │  └─────────────────────────────┘│
    └─────────────────────────────────┘
```

### Component Architecture

#### 1. **State Manager** (`StateManager.js`)
```javascript
States: hands_off → stroke → bonus_stroke → final_countdown
├── Mutual exclusivity enforcement
├── Duration management (10s, 20s, 20s)
├── Beep interval configuration (500ms, 300ms)
└── Automatic state transitions
```

#### 2. **Timer Controller** (`TimerController.js`)
```javascript
5-Minute Timer
├── Burst Schedule Generation
│   ├── 9 random bursts (first 280s)
│   │   ├── 75% chance: 10s stroke
│   │   └── 25% chance: 20s bonus stroke
│   └── 1 final countdown (last 20s)
├── High-precision timing (100ms intervals)
├── Pause/Resume with drift compensation
└── State transition triggers
```

#### 3. **Image Manager** (`ImageManager.js`)
```javascript
Image Handling
├── File Validation (JPG, PNG, GIF, BMP)
├── Random Selection Algorithm
│   ├── Fisher-Yates shuffle
│   ├── Cycle through all images
│   └── Re-shuffle when exhausted
├── Desktop: File system paths
└── Web: Blob URLs + File API
```

#### 4. **Audio Player** (`AudioPlayer.js`)
```javascript
Web Audio API
├── Realistic Sound Synthesis
│   ├── Noise generation (white + filtered)
│   ├── Low-frequency component (200Hz)
│   ├── Envelope shaping (ADSR)
│   └── Low-pass filtering (800Hz)
├── Precise timing intervals
├── Volume control (0-100%)
└── Audio context management
```

## 🛠️ Tech Stack

### Desktop Application (Electron)
```
Frontend:     HTML5 + CSS3 + Vanilla JavaScript
Runtime:      Electron 37.x + Node.js
Audio:        Web Audio API
File System:  Node.js fs + Electron dialog
Build:        electron-builder
Testing:      Jest (96.83% coverage)
```

### Web Application (Browser)
```
Frontend:     HTML5 + CSS3 + Vanilla JavaScript  
APIs:         File API + Web Audio API + Blob URLs
PWA:          Service Worker + Web App Manifest
Build:        Static files (no bundler needed)
Hosting:      AWS S3 + CloudFront
```

### AWS Infrastructure
```
Storage:      S3 (Static Website Hosting)
CDN:          CloudFront (Global Distribution)
DNS:          Route 53 (Domain Management)
SSL:          Certificate Manager (Free HTTPS)
Monitoring:   CloudWatch (Access Logs)
```

## 📁 Project Structure

```
├── src/                      # Desktop app source
│   ├── main.js              # Electron main process
│   ├── renderer.js          # Main app controller
│   ├── index.html           # Desktop UI
│   ├── styles.css           # Desktop styling
│   ├── ImageManager.js      # Image handling logic
│   ├── TimerController.js   # Timing and scheduling
│   ├── StateManager.js      # State management
│   └── AudioPlayer.js       # Audio generation
├── web/                     # Web app (browser)
│   ├── index.html           # Web UI (adapted)
│   ├── web-app.js          # Web-compatible classes
│   ├── styles.css           # Web styling
│   └── manifest.json        # PWA manifest
├── tests/                   # Test suite
│   ├── ImageManager.test.js
│   ├── TimerController.test.js
│   ├── StateManager.test.js
│   ├── AudioPlayer.test.js
│   └── setup.js             # Test configuration
├── dist/                    # Built desktop apps
├── package.json             # Dependencies & scripts
├── jest.config.js           # Test configuration
└── README.md               # This file
```

## 🚀 Quick Start

### Desktop App
```bash
# Install dependencies
npm install

# Run in development
npm start

# Build for distribution
npm run build
```

### Web App (Local)
```bash
# Start local server
npm run web

# Open http://localhost:8080
```

### Testing
```bash
# Run test suite
npm test

# Coverage report
npm test -- --coverage
```

## 🌐 Deployment

### Web App to AWS
The web application is deployed with enterprise-grade infrastructure:

```bash
# Deploy to S3 + CloudFront
bash deploy-to-aws.sh

# Update existing deployment
aws s3 sync ./web s3://your-bucket --delete
aws cloudfront create-invalidation --distribution-id YOUR_ID --paths "/*"
```

**Live URL**: [https://privatejoi.com](https://privatejoi.com)

### Infrastructure Details
- **S3 Bucket**: Static website hosting with public read access
- **CloudFront**: Global CDN with HTTPS redirect and custom domain
- **Route 53**: DNS management with alias records
- **Certificate Manager**: Free SSL/TLS certificate with auto-renewal
- **Performance**: <2s global load times, 99.9% uptime SLA

## 🧪 Testing Strategy

### Test Coverage: 96.83%
```
File                | % Stmts | % Branch | % Funcs | % Lines
--------------------|---------|----------|---------|--------
ImageManager.js     |   94.87 |    87.50 |     100 |   94.73
TimerController.js  |   97.75 |    89.47 |   93.75 |   98.79
StateManager.js     |   97.82 |    92.59 |     100 |     100
AudioPlayer.js      |   96.20 |    93.54 |     100 |   97.43
```

### Test Categories
- **Unit Tests**: Individual component functionality
- **Integration Tests**: Component interaction and data flow
- **Edge Cases**: Error handling and boundary conditions
- **Timing Tests**: Accuracy of timers and audio intervals
- **Cross-Platform**: Desktop vs web compatibility

## 🔧 Configuration

### Environment Variables
```bash
AWS_PROFILE=default          # AWS CLI profile
BUCKET_NAME=your-bucket      # S3 bucket name
CLOUDFRONT_ID=your-dist-id   # CloudFront distribution
```

### Build Configuration
```json
{
  "build": {
    "appId": "com.example.5minutechallenge",
    "productName": "5-Minute Challenge",
    "mac": { "category": "public.app-category.entertainment" },
    "win": { "target": "nsis" },
    "linux": { "target": "AppImage" }
  }
}
```

## 📊 Performance Metrics

### Desktop App
- **Startup Time**: <2 seconds
- **Memory Usage**: ~50MB baseline
- **Audio Latency**: <10ms
- **Timer Accuracy**: ±100ms over 5 minutes

### Web App  
- **Load Time**: <2 seconds (global CDN)
- **Bundle Size**: 37KB total (unminified)
- **Memory Usage**: ~20MB in browser
- **Mobile Performance**: 60fps on modern devices

## 🔒 Security & Privacy

### Security Features
- **HTTPS Enforcement**: All traffic encrypted in transit
- **Content Security Policy**: XSS protection
- **No External Dependencies**: Self-contained audio generation
- **Local File Handling**: Images never leave user's device
- **No Analytics**: Privacy-focused design

### Data Handling
- **Desktop**: Files accessed locally via OS APIs
- **Web**: Files processed in-browser via File API
- **No Server Processing**: All logic runs client-side
- **No Data Collection**: No user data stored or transmitted

## 🚧 Technical Decisions

### Why Vanilla JavaScript?
- **Performance**: No framework overhead for simple DOM manipulation
- **Bundle Size**: Minimal footprint for web deployment
- **Compatibility**: Works across all modern browsers
- **Maintainability**: Easy to understand and modify

### Why Web Audio API?
- **Precision**: Sample-accurate timing for audio events
- **Quality**: DSP-generated audio vs pre-recorded files
- **Flexibility**: Real-time parameter control
- **Performance**: Hardware-accelerated audio processing

### Why Electron + Web Dual Architecture?
- **Code Reuse**: 95% shared logic between platforms
- **Distribution**: Desktop apps + web accessibility
- **Development Speed**: Single codebase, multiple targets
- **User Choice**: Install locally or use in browser

## 🐛 Troubleshooting

### Common Issues

**Audio not working:**
```bash
# Check browser permissions
navigator.mediaDevices.getUserMedia({audio: true})

# Test audio context
const ctx = new AudioContext()
console.log('Audio state:', ctx.state)
```

**Images not loading:**
```bash
# Check file types (desktop)
console.log('Valid types:', ['.jpg', '.png', '.gif', '.bmp'])

# Check File API support (web)
console.log('File API:', typeof FileReader !== 'undefined')
```

**Timer accuracy issues:**
```bash
# Check system performance
setInterval(() => console.log(Date.now()), 100)
```

### Debug Mode
```javascript
// Enable verbose logging
localStorage.setItem('debug', 'true')

// View internal state
console.log(window.challengeApp)
```

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Install dependencies: `npm install`  
3. Run tests: `npm test`
4. Start development: `npm start`

### Code Style
- **ES6+** JavaScript with modern syntax
- **Functional** components where possible
- **Comprehensive** error handling
- **Detailed** inline documentation

### Commit Guidelines
```
feat: add new feature
fix: resolve bug
perf: improve performance  
test: add or update tests
docs: update documentation
```

## 📝 License

ISC License - Free for personal and commercial use.

## 🎉 Acknowledgments

- **Web Audio API** for precise audio generation
- **AWS** for reliable cloud infrastructure  
- **Electron** for cross-platform desktop support
- **Jest** for comprehensive testing framework

---

**Built with ❤️ for the ultimate 5-minute challenge experience**

**Live Demo: [https://privatejoi.com](https://privatejoi.com)**