# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a dual-platform 5-minute challenge application built with Electron (desktop) and vanilla JavaScript (web). The app provides timed challenges with image slideshow, audio feedback, and four distinct states: hands_off, stroke, bonus_stroke, and final_countdown.

## Development Commands

```bash
# Start desktop app in development
npm start

# Build desktop app for distribution
npm run build

# Run test suite with coverage
npm test

# Start web app locally (serves on localhost:8080)
npm run web

# Deploy web app to AWS S3/CloudFront
npm run web-deploy
bash deploy-to-aws.sh
```

## Architecture Overview

### Core Components (src/)

- **StateManager.js** - Manages four mutually exclusive states with precise timing
  - States: hands_off → stroke (10s) → bonus_stroke (20s) → final_countdown (20s)
  - Beep intervals: 500ms for stroke/bonus_stroke, 300ms for final_countdown
  
- **TimerController.js** - 5-minute precision timer with burst scheduling
  - Generates 9 random bursts in first 280 seconds (75% stroke, 25% bonus_stroke)
  - Final countdown always in last 20 seconds
  - High-precision timing with drift compensation
  
- **ImageManager.js** - File handling with randomization
  - Desktop: File system paths via Electron dialog
  - Web: Blob URLs via File API
  - Fisher-Yates shuffle algorithm for random selection
  
- **AudioPlayer.js** - Web Audio API synthesis
  - Realistic audio generation (no pre-recorded files)
  - Precise timing intervals with envelope shaping
  - Low-pass filtering at 800Hz, 200Hz base frequency

### Platform Differences

- **Desktop (src/)**: Uses Electron APIs for file access and native dialogs
- **Web (web/)**: Uses File API and Blob URLs, includes web-compatible class variants in web-app.js

### Dual Architecture Pattern

95% code reuse between platforms. Core classes (StateManager, TimerController, AudioPlayer) work identically. Only ImageManager has platform-specific implementations.

## Testing

- **Framework**: Jest with 96.83% coverage
- **Config**: jest.config.js excludes main.js and renderer.js from coverage
- **Setup**: tests/setup.js mocks Web Audio API and provides fake timers
- **Test files**: tests/*.test.js for each core component

## Key Technical Decisions

- **Vanilla JavaScript**: No framework overhead, minimal bundle size
- **Web Audio API**: Sample-accurate timing, real-time synthesis
- **Electron + Web**: Single codebase, multiple deployment targets
- **Client-side only**: No server processing, privacy-focused

## File Structure Notes

- `src/` - Desktop Electron app source
- `web/` - Browser-compatible version  
- `tests/` - Comprehensive test suite
- `coverage/` - Test coverage reports
- `dist/` - Built desktop applications (generated)

## Development Notes

- Timer accuracy: ±100ms over 5 minutes using 100ms intervals
- Audio latency: <10ms with Web Audio API
- Image transitions: 5-second intervals with fade effects
- State transitions are mutually exclusive and automatically timed
- All file processing happens client-side for privacy

## AWS Deployment

Web version deploys to S3 + CloudFront with custom domain. Deployment scripts handle bucket sync and CDN invalidation.