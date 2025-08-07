// Web-compatible versions of the core classes
class WebImageManager {
    constructor() {
        this.imageFiles = [];
        this.imageUrls = [];
        this.shuffledUrls = [];
        this.currentIndex = 0;
        this.usedImages = new Set();
    }

    setImages(files) {
        // Clean up old URLs
        this.imageUrls.forEach(url => URL.revokeObjectURL(url));
        
        this.imageFiles = [...files];
        this.imageUrls = files.map(file => URL.createObjectURL(file));
        this.reset();
    }

    addImages(files) {
        const newUrls = files.map(file => URL.createObjectURL(file));
        this.imageFiles.push(...files);
        this.imageUrls.push(...newUrls);
        this.reset();
    }

    removeImage(url) {
        const index = this.imageUrls.indexOf(url);
        if (index > -1) {
            URL.revokeObjectURL(url);
            this.imageUrls.splice(index, 1);
            this.imageFiles.splice(index, 1);
            this.reset();
        }
    }

    reset() {
        this.shuffledUrls = this.shuffleArray([...this.imageUrls]);
        this.currentIndex = 0;
        this.usedImages.clear();
    }

    getNextImage() {
        if (this.imageUrls.length === 0) {
            return null;
        }

        if (this.usedImages.size === this.imageUrls.length) {
            this.reset();
        }

        if (this.currentIndex >= this.shuffledUrls.length) {
            this.shuffledUrls = this.shuffleArray([...this.imageUrls]);
            this.currentIndex = 0;
        }

        const imageUrl = this.shuffledUrls[this.currentIndex];
        this.usedImages.add(imageUrl);
        this.currentIndex++;

        return imageUrl;
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    getImageCount() {
        return this.imageUrls.length;
    }

    getAllImages() {
        return [...this.imageUrls];
    }

    hasImages() {
        return this.imageUrls.length > 0;
    }

    validateImageFile(file) {
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp', 'image/webp'];
        return validTypes.includes(file.type);
    }

    destroy() {
        this.imageUrls.forEach(url => URL.revokeObjectURL(url));
        this.imageUrls = [];
        this.imageFiles = [];
    }
}

// Copy the exact TimerController class
class WebTimerController {
    constructor(onStateChange, onTimeUpdate, onComplete) {
        this.onStateChange = onStateChange;
        this.onTimeUpdate = onTimeUpdate;
        this.onComplete = onComplete;
        
        this.totalDuration = 300;
        this.timeRemaining = this.totalDuration;
        this.isRunning = false;
        this.isPaused = false;
        
        this.burstSchedule = [];
        this.currentBurstIndex = 0;
        this.timer = null;
        this.startTime = null;
        this.pausedTime = 0;
    }

    generateBurstSchedule() {
        this.burstSchedule = [];
        
        this.burstSchedule.push({
            startTime: 280,
            duration: 20,
            type: 'final_countdown'
        });

        const availableTime = 280;
        const burstCount = 9;
        const interval = availableTime / burstCount;
        
        for (let i = 0; i < burstCount; i++) {
            const startTime = Math.floor(i * interval);
            const isBonus = Math.random() < 0.25;
            const duration = isBonus ? 20 : 10;
            const type = isBonus ? 'bonus_stroke' : 'stroke';
            
            this.burstSchedule.push({
                startTime,
                duration,
                type
            });
        }

        this.burstSchedule.sort((a, b) => a.startTime - b.startTime);
        this.currentBurstIndex = 0;
    }

    start() {
        if (this.isRunning) return;
        
        this.generateBurstSchedule();
        this.isRunning = true;
        this.isPaused = false;
        this.startTime = Date.now() - this.pausedTime;
        this.currentBurstIndex = 0;
        
        this.timer = setInterval(() => {
            this.tick();
        }, 100);
        
        this.onStateChange('hands_off');
    }

    pause() {
        if (!this.isRunning || this.isPaused) return;
        
        this.isPaused = true;
        this.pausedTime = Date.now() - this.startTime;
        clearInterval(this.timer);
    }

    resume() {
        if (!this.isRunning || !this.isPaused) return;
        
        this.isPaused = false;
        this.startTime = Date.now() - this.pausedTime;
        
        this.timer = setInterval(() => {
            this.tick();
        }, 100);
    }

    stop() {
        this.isRunning = false;
        this.isPaused = false;
        this.timeRemaining = this.totalDuration;
        this.pausedTime = 0;
        this.currentBurstIndex = 0;
        
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        
        this.onStateChange('hands_off');
    }

    tick() {
        if (!this.isRunning || this.isPaused) return;
        
        const elapsed = (Date.now() - this.startTime) / 1000;
        this.timeRemaining = Math.max(0, this.totalDuration - elapsed);
        
        this.onTimeUpdate(this.timeRemaining);
        this.checkBurstStates(elapsed);
        
        if (this.timeRemaining <= 0) {
            this.stop();
            this.onComplete();
        }
    }

    checkBurstStates(elapsed) {
        if (this.currentBurstIndex < this.burstSchedule.length) {
            const currentBurst = this.burstSchedule[this.currentBurstIndex];
            const burstEndTime = currentBurst.startTime + currentBurst.duration;
            
            if (elapsed >= currentBurst.startTime && elapsed < burstEndTime) {
                this.onStateChange(currentBurst.type);
                return;
            }
            
            if (elapsed >= burstEndTime) {
                this.currentBurstIndex++;
                this.onStateChange('hands_off');
                return;
            }
        }
        
        if (!this.isInBurst(elapsed)) {
            this.onStateChange('hands_off');
        }
    }

    isInBurst(elapsed) {
        for (const burst of this.burstSchedule) {
            if (elapsed >= burst.startTime && elapsed < burst.startTime + burst.duration) {
                return true;
            }
        }
        return false;
    }

    getTimeRemaining() {
        return this.timeRemaining;
    }

    getFormattedTime() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = Math.floor(this.timeRemaining % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    isActive() {
        return this.isRunning && !this.isPaused;
    }

    getBurstSchedule() {
        return [...this.burstSchedule];
    }
}

// Copy the exact StateManager class
class WebStateManager {
    constructor(onStateChange) {
        this.onStateChange = onStateChange;
        this.currentState = 'hands_off';
        this.stateStartTime = null;
        this.stateTimer = null;
        
        this.states = {
            hands_off: {
                message: 'Hands off',
                beepInterval: null,
                duration: null
            },
            stroke: {
                message: 'Stroke',
                beepInterval: 500,
                duration: 10000
            },
            bonus_stroke: {
                message: 'Bonus stroke',
                beepInterval: 500,
                duration: 20000
            },
            final_countdown: {
                message: 'Final countdown',
                beepInterval: 300,
                duration: 20000
            }
        };
    }

    setState(newState) {
        if (this.currentState === newState) return;
        
        if (this.stateTimer) {
            clearTimeout(this.stateTimer);
            this.stateTimer = null;
        }
        
        const previousState = this.currentState;
        this.currentState = newState;
        this.stateStartTime = Date.now();
        
        this.onStateChange(newState, previousState);
        
        const stateConfig = this.states[newState];
        if (stateConfig && stateConfig.duration) {
            this.stateTimer = setTimeout(() => {
                this.setState('hands_off');
            }, stateConfig.duration);
        }
    }

    getCurrentState() {
        return this.currentState;
    }

    getCurrentStateMessage() {
        const stateConfig = this.states[this.currentState];
        return stateConfig ? stateConfig.message : 'Unknown state';
    }

    getCurrentStateBeepInterval() {
        const stateConfig = this.states[this.currentState];
        return stateConfig ? stateConfig.beepInterval : null;
    }

    getStateElapsedTime() {
        if (!this.stateStartTime) return 0;
        return Date.now() - this.stateStartTime;
    }

    getStateRemainingTime() {
        const stateConfig = this.states[this.currentState];
        if (!stateConfig || !stateConfig.duration) return null;
        
        const elapsed = this.getStateElapsedTime();
        return Math.max(0, stateConfig.duration - elapsed);
    }

    shouldBeep() {
        const beepInterval = this.getCurrentStateBeepInterval();
        return beepInterval !== null;
    }

    reset() {
        if (this.stateTimer) {
            clearTimeout(this.stateTimer);
            this.stateTimer = null;
        }
        
        this.currentState = 'hands_off';
        this.stateStartTime = null;
    }

    getExpectedBeepCount() {
        const stateConfig = this.states[this.currentState];
        if (!stateConfig || !stateConfig.beepInterval || !stateConfig.duration) {
            return 0;
        }
        
        return Math.floor(stateConfig.duration / stateConfig.beepInterval);
    }
}

// Copy the exact AudioPlayer class
class WebAudioPlayer {
    constructor() {
        this.audioContext = null;
        this.isInitialized = false;
        this.volume = 0.5;
        this.beepTimer = null;
        this.isBeeping = false;
        this.beepCount = 0;
        this.maxBeeps = 0;
    }

    async initialize() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Failed to initialize audio:', error);
            return false;
        }
    }

    createBeepSound(frequency = 200, duration = 80) {
        if (!this.isInitialized || !this.audioContext) {
            return null;
        }

        try {
            const bufferSize = this.audioContext.sampleRate * duration / 1000;
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const output = buffer.getChannelData(0);
            
            for (let i = 0; i < bufferSize; i++) {
                const decay = Math.exp(-i / (bufferSize * 0.1));
                const noise = (Math.random() * 2 - 1) * decay;
                const thump = Math.sin(2 * Math.PI * frequency * i / this.audioContext.sampleRate) * decay * 0.5;
                output[i] = (noise * 0.3 + thump * 0.7) * this.volume;
            }
            
            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            const filterNode = this.audioContext.createBiquadFilter();
            
            source.buffer = buffer;
            
            filterNode.type = 'lowpass';
            filterNode.frequency.setValueAtTime(800, this.audioContext.currentTime);
            filterNode.Q.setValueAtTime(0.5, this.audioContext.currentTime);
            
            source.connect(gainNode);
            gainNode.connect(filterNode);
            filterNode.connect(this.audioContext.destination);
            
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(1, this.audioContext.currentTime + 0.005);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration / 1000);
            
            source.start(this.audioContext.currentTime);
            
            return source;
        } catch (error) {
            console.error('Failed to create beep sound:', error);
            return null;
        }
    }

    playBeep(frequency = 200, duration = 80) {
        if (!this.isInitialized) {
            console.warn('Audio not initialized');
            return false;
        }

        const beep = this.createBeepSound(frequency, duration);
        return beep !== null;
    }

    startBeeping(interval, maxBeeps = Infinity) {
        if (this.isBeeping) {
            this.stopBeeping();
        }

        this.isBeeping = true;
        this.beepCount = 0;
        this.maxBeeps = maxBeeps;

        this.playBeep();
        this.beepCount++;

        this.beepTimer = setInterval(() => {
            if (this.beepCount >= this.maxBeeps) {
                this.stopBeeping();
                return;
            }

            this.playBeep();
            this.beepCount++;
        }, interval);
    }

    stopBeeping() {
        if (this.beepTimer) {
            clearInterval(this.beepTimer);
            this.beepTimer = null;
        }
        this.isBeeping = false;
        this.beepCount = 0;
        this.maxBeeps = 0;
    }

    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
    }

    getVolume() {
        return this.volume;
    }

    isPlaying() {
        return this.isBeeping;
    }

    getBeepCount() {
        return this.beepCount;
    }

    async resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            try {
                await this.audioContext.resume();
                return true;
            } catch (error) {
                console.error('Failed to resume audio context:', error);
                return false;
            }
        }
        return true;
    }

    async testBeep() {
        if (!this.isInitialized) {
            const initialized = await this.initialize();
            if (!initialized) return false;
        }

        await this.resumeContext();
        return this.playBeep(200, 120);
    }

    destroy() {
        this.stopBeeping();
        
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
        
        this.isInitialized = false;
    }
}

// Main Web App Class
class WebChallengeApp {
    constructor() {
        try {
            this.imageManager = new WebImageManager();
            this.audioPlayer = new WebAudioPlayer();
            this.stateManager = new WebStateManager(this.onStateChange.bind(this));
            this.timerController = new WebTimerController(
                this.onTimerStateChange.bind(this),
                this.onTimeUpdate.bind(this),
                this.onChallengeComplete.bind(this)
            );
            
            this.slideshowInterval = null;
            this.currentState = 'hands_off';
            this.isInitialized = false;
            this.stateCountdownInterval = null;
            
            this.initializeUI();
            this.bindEvents();
        } catch (error) {
            console.error('Failed to initialize WebChallengeApp:', error);
            this.showFatalError('Application failed to initialize. Please refresh the page.');
        }
    }

    initializeUI() {
        this.elements = {
            currentImage: document.getElementById('current-image'),
            noImagesMessage: document.getElementById('no-images-message'),
            stateMessage: document.getElementById('state-message'),
            stateCountdown: document.getElementById('state-countdown'),
            timerText: document.getElementById('timer-text'),
            startBtn: document.getElementById('start-btn'),
            pauseBtn: document.getElementById('pause-btn'),
            stopBtn: document.getElementById('stop-btn'),
            volumeSlider: document.getElementById('volume-slider'),
            volumeDisplay: document.getElementById('volume-display'),
            selectImagesBtn: document.getElementById('select-images-btn'),
            testAudioBtn: document.getElementById('test-audio-btn'),
            imageCount: document.getElementById('image-count'),
            fileInput: document.getElementById('file-input'),
            app: document.getElementById('app')
        };
        
        this.updateImageCount();
    }

    bindEvents() {
        // UI Controls
        this.elements.startBtn.addEventListener('click', () => this.startChallenge());
        this.elements.pauseBtn.addEventListener('click', () => this.pauseChallenge());
        this.elements.stopBtn.addEventListener('click', () => this.stopChallenge());
        this.elements.selectImagesBtn.addEventListener('click', () => this.selectImages());
        this.elements.testAudioBtn.addEventListener('click', () => this.testAudio());
        
        // File input
        this.elements.fileInput.addEventListener('change', (e) => {
            this.handleFilesSelected(e.target.files);
        });
        
        // Volume control
        this.elements.volumeSlider.addEventListener('input', (e) => {
            const volume = e.target.value / 100;
            this.audioPlayer.setVolume(volume);
            this.elements.volumeDisplay.textContent = `${e.target.value}%`;
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && !e.target.matches('input, button')) {
                e.preventDefault();
                if (this.timerController.isActive()) {
                    this.pauseChallenge();
                } else if (this.imageManager.hasImages()) {
                    this.startChallenge();
                }
            }
        });
    }

    async startChallenge() {
        if (!this.imageManager.hasImages()) {
            alert('Please select some images first!');
            return;
        }

        if (!this.isInitialized) {
            const audioInitialized = await this.audioPlayer.initialize();
            if (!audioInitialized) {
                console.warn('Audio initialization failed');
            }
            this.isInitialized = true;
        }

        await this.audioPlayer.resumeContext();
        
        this.timerController.start();
        this.startSlideshow();
        
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.stopBtn.disabled = false;
        
        // Track challenge start
        if (typeof window.trackEvent === 'function') {
            window.trackEvent('challenge_started', {
                image_count: this.imageManager.getImageCount()
            });
        }
    }

    pauseChallenge() {
        if (this.timerController.isActive()) {
            this.timerController.pause();
            this.audioPlayer.stopBeeping();
            this.stopSlideshow();
            
            this.elements.startBtn.disabled = false;
            this.elements.pauseBtn.disabled = true;
        } else {
            this.timerController.resume();
            this.startSlideshow();
            
            this.elements.startBtn.disabled = true;
            this.elements.pauseBtn.disabled = false;
        }
    }

    stopChallenge() {
        this.timerController.stop();
        this.audioPlayer.stopBeeping();
        this.stopSlideshow();
        this.stateManager.reset();
        
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.stopBtn.disabled = true;
        
        this.elements.timerText.textContent = '5:00';
        this.elements.stateMessage.textContent = 'Hands off';
        this.elements.app.className = 'state-hands-off';
    }

    selectImages() {
        this.elements.fileInput.click();
    }

    async testAudio() {
        if (!this.isInitialized) {
            const initialized = await this.audioPlayer.initialize();
            if (!initialized) {
                alert('Audio initialization failed. Please check your browser permissions.');
                return;
            }
            this.isInitialized = true;
        }

        const success = await this.audioPlayer.testBeep();
        if (!success) {
            alert('Audio test failed');
        }
    }

    handleFilesSelected(files) {
        if (!files || files.length === 0) {
            return;
        }

        try {
            const validFiles = Array.from(files).filter(file => {
                if (!this.imageManager.validateImageFile(file)) {
                    console.warn(`Invalid image format: ${file.name}`);
                    return false;
                }
                return true;
            });

            if (validFiles.length === 0) {
                alert('No valid image files selected. Please select JPG, PNG, GIF, BMP, or WebP files.');
                return;
            }

            if (validFiles.length < files.length) {
                alert(`${files.length - validFiles.length} invalid files were ignored.`);
            }

            this.imageManager.setImages(validFiles);
            this.updateImageCount();
            
            this.showNextImage();
        } catch (error) {
            console.error('Error handling selected files:', error);
            alert('Failed to load selected images');
        }
    }

    startSlideshow() {
        if (this.slideshowInterval) {
            clearInterval(this.slideshowInterval);
        }
        
        this.showNextImage();
        this.slideshowInterval = setInterval(() => {
            this.showNextImage();
        }, 5000);
    }

    stopSlideshow() {
        if (this.slideshowInterval) {
            clearInterval(this.slideshowInterval);
            this.slideshowInterval = null;
        }
    }

    showNextImage() {
        if (!this.imageManager.hasImages()) {
            this.elements.currentImage.style.display = 'none';
            this.elements.noImagesMessage.style.display = 'block';
            return;
        }

        try {
            const imageUrl = this.imageManager.getNextImage();
            if (!imageUrl) {
                console.warn('No image URL returned from ImageManager');
                return;
            }

            this.elements.currentImage.onerror = () => {
                console.error(`Failed to load image: ${imageUrl}`);
                this.imageManager.removeImage(imageUrl);
                
                if (this.imageManager.hasImages()) {
                    setTimeout(() => this.showNextImage(), 100);
                } else {
                    this.elements.currentImage.style.display = 'none';
                    this.elements.noImagesMessage.style.display = 'block';
                }
            };

            this.elements.currentImage.onload = () => {
                this.elements.currentImage.classList.add('fade-in');
                this.elements.noImagesMessage.style.display = 'none';
                
                setTimeout(() => {
                    this.elements.currentImage.classList.remove('fade-in');
                }, 300);
            };

            this.elements.currentImage.src = imageUrl;
            this.elements.currentImage.style.display = 'block';
        } catch (error) {
            console.error('Error showing next image:', error);
        }
    }

    onTimerStateChange(newState) {
        this.stateManager.setState(newState);
    }

    onStateChange(newState, previousState) {
        this.currentState = newState;
        this.elements.stateMessage.textContent = this.stateManager.getCurrentStateMessage();
        this.elements.app.className = `state-${newState.replace('_', '-')}`;
        
        // Handle countdown display for timed states
        if (newState === 'stroke' || newState === 'bonus_stroke' || newState === 'final_countdown') {
            this.elements.stateCountdown.style.display = 'block';
            this.startStateCountdown();
        } else {
            this.elements.stateCountdown.style.display = 'none';
            this.stopStateCountdown();
        }
        
        // Handle audio beeping
        this.audioPlayer.stopBeeping();
        
        if (this.stateManager.shouldBeep()) {
            const interval = this.stateManager.getCurrentStateBeepInterval();
            const expectedBeeps = this.stateManager.getExpectedBeepCount();
            this.audioPlayer.startBeeping(interval, expectedBeeps);
        }
    }

    onTimeUpdate(timeRemaining) {
        this.elements.timerText.textContent = this.formatTime(timeRemaining);
    }

    onChallengeComplete() {
        this.stopSlideshow();
        this.audioPlayer.stopBeeping();
        
        this.elements.startBtn.disabled = false;
        this.elements.pauseBtn.disabled = true;
        this.elements.stopBtn.disabled = true;
        
        // Track challenge completion
        if (typeof window.trackEvent === 'function') {
            window.trackEvent('challenge_completed', {
                duration: '5_minutes',
                image_count: this.imageManager.getImageCount()
            });
        }
        
        setTimeout(() => {
            this.elements.stateMessage.textContent = 'Challenge Complete!';
            this.elements.app.className = 'state-complete';
        }, 100);
    }

    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    updateImageCount() {
        const count = this.imageManager.getImageCount();
        this.elements.imageCount.textContent = `${count} image${count !== 1 ? 's' : ''} selected`;
        
        if (count === 0) {
            this.elements.currentImage.style.display = 'none';
            this.elements.noImagesMessage.style.display = 'block';
        }
    }

    startStateCountdown() {
        if (this.stateCountdownInterval) {
            clearInterval(this.stateCountdownInterval);
        }
        
        this.stateCountdownInterval = setInterval(() => {
            const remainingTime = this.stateManager.getStateRemainingTime();
            if (remainingTime !== null && remainingTime > 0) {
                const seconds = Math.ceil(remainingTime / 1000);
                this.elements.stateCountdown.textContent = `${seconds}s`;
            } else {
                this.stopStateCountdown();
            }
        }, 100);
    }
    
    stopStateCountdown() {
        if (this.stateCountdownInterval) {
            clearInterval(this.stateCountdownInterval);
            this.stateCountdownInterval = null;
        }
        this.elements.stateCountdown.textContent = '';
    }

    showFatalError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 0, 0, 0.9);
            color: white;
            padding: 2rem;
            border-radius: 10px;
            text-align: center;
            z-index: 9999;
            font-size: 1.2rem;
            max-width: 80%;
        `;
        errorDiv.textContent = message;
        document.body.appendChild(errorDiv);
    }

    destroy() {
        try {
            if (this.slideshowInterval) {
                clearInterval(this.slideshowInterval);
                this.slideshowInterval = null;
            }
            
            if (this.stateCountdownInterval) {
                clearInterval(this.stateCountdownInterval);
                this.stateCountdownInterval = null;
            }
            
            if (this.timerController) {
                this.timerController.stop();
            }
            
            if (this.audioPlayer) {
                this.audioPlayer.destroy();
            }
            
            if (this.stateManager) {
                this.stateManager.reset();
            }
            
            if (this.imageManager) {
                this.imageManager.destroy();
            }
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
    }
}

// Initialize the web app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.challengeApp = new WebChallengeApp();
        
        // Add cleanup on window unload
        window.addEventListener('beforeunload', () => {
            if (window.challengeApp) {
                window.challengeApp.destroy();
            }
        });
    } catch (error) {
        console.error('Failed to start web application:', error);
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #000; color: #fff; font-family: Arial, sans-serif;">
                <div style="text-align: center;">
                    <h1>Application Error</h1>
                    <p>Failed to start the 5-Minute Challenge web application.</p>
                    <p>Please refresh the page or contact support if the problem persists.</p>
                    <button onclick="location.reload()" style="padding: 1rem 2rem; font-size: 1rem; margin-top: 1rem;">Reload Application</button>
                </div>
            </div>
        `;
    }
});