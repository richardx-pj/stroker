const { ipcRenderer } = require('electron');
const ImageManager = require('./ImageManager');
const TimerController = require('./TimerController');
const StateManager = require('./StateManager');
const AudioPlayer = require('./AudioPlayer');

class ChallengeApp {
    constructor() {
        try {
            this.imageManager = new ImageManager();
            this.audioPlayer = new AudioPlayer();
            this.stateManager = new StateManager(this.onStateChange.bind(this));
            this.timerController = new TimerController(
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
            console.error('Failed to initialize ChallengeApp:', error);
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
            currentStatus: document.getElementById('current-status'),
            imageInfo: document.getElementById('image-info'),
            app: document.getElementById('app')
        };
        
        this.updateImageCount();
        this.updateStatus('Ready - Select images to begin');
    }

    bindEvents() {
        // UI Controls
        this.elements.startBtn.addEventListener('click', () => this.startChallenge());
        this.elements.pauseBtn.addEventListener('click', () => this.pauseChallenge());
        this.elements.stopBtn.addEventListener('click', () => this.stopChallenge());
        this.elements.selectImagesBtn.addEventListener('click', () => this.selectImages());
        this.elements.testAudioBtn.addEventListener('click', () => this.testAudio());
        
        // Volume control
        this.elements.volumeSlider.addEventListener('input', (e) => {
            const volume = e.target.value / 100;
            this.audioPlayer.setVolume(volume);
            this.elements.volumeDisplay.textContent = `${e.target.value}%`;
        });

        // IPC Events
        ipcRenderer.on('images-selected', (event, filePaths) => {
            this.handleImagesSelected(filePaths);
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
            this.updateStatus('Error: No images selected');
            return;
        }

        if (!this.isInitialized) {
            const audioInitialized = await this.audioPlayer.initialize();
            if (!audioInitialized) {
                this.updateStatus('Warning: Audio initialization failed');
            }
            this.isInitialized = true;
        }

        await this.audioPlayer.resumeContext();
        
        this.timerController.start();
        this.startSlideshow();
        
        this.elements.startBtn.disabled = true;
        this.elements.pauseBtn.disabled = false;
        this.elements.stopBtn.disabled = false;
        
        this.updateStatus('Challenge running...');
    }

    pauseChallenge() {
        if (this.timerController.isActive()) {
            this.timerController.pause();
            this.audioPlayer.stopBeeping();
            this.stopSlideshow();
            
            this.elements.startBtn.disabled = false;
            this.elements.pauseBtn.disabled = true;
            
            this.updateStatus('Challenge paused');
        } else {
            this.timerController.resume();
            this.startSlideshow();
            
            this.elements.startBtn.disabled = true;
            this.elements.pauseBtn.disabled = false;
            
            this.updateStatus('Challenge resumed');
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
        
        this.updateStatus('Challenge stopped');
    }

    async selectImages() {
        // Send message to main process to open file dialog
        const { ipcRenderer } = require('electron');
        ipcRenderer.send('select-images');
    }

    async testAudio() {
        if (!this.isInitialized) {
            const initialized = await this.audioPlayer.initialize();
            if (!initialized) {
                this.updateStatus('Audio initialization failed');
                return;
            }
            this.isInitialized = true;
        }

        const success = await this.audioPlayer.testBeep();
        this.updateStatus(success ? 'Audio test successful' : 'Audio test failed');
    }

    handleImagesSelected(filePaths) {
        if (!filePaths || filePaths.length === 0) {
            this.updateStatus('No images selected');
            return;
        }

        try {
            // Validate image paths
            const validImages = filePaths.filter(path => {
                if (!this.imageManager.validateImagePath(path)) {
                    console.warn(`Invalid image format: ${path}`);
                    return false;
                }
                return true;
            });

            if (validImages.length === 0) {
                this.updateStatus('Error: No valid image files selected');
                return;
            }

            if (validImages.length < filePaths.length) {
                this.updateStatus(`Warning: ${filePaths.length - validImages.length} invalid files ignored`);
            }

            this.imageManager.setImages(validImages);
            this.updateImageCount();
            this.updateStatus(`${validImages.length} images selected`);
            
            // Show first image
            this.showNextImage();
        } catch (error) {
            console.error('Error handling selected images:', error);
            this.updateStatus('Error: Failed to load selected images');
        }
    }

    startSlideshow() {
        if (this.slideshowInterval) {
            clearInterval(this.slideshowInterval);
        }
        
        this.showNextImage();
        this.slideshowInterval = setInterval(() => {
            this.showNextImage();
        }, 5000); // Change image every 5 seconds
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
            const imagePath = this.imageManager.getNextImage();
            if (!imagePath) {
                console.warn('No image path returned from ImageManager');
                return;
            }

            // Add error handling for image loading
            this.elements.currentImage.onerror = () => {
                console.error(`Failed to load image: ${imagePath}`);
                this.updateStatus(`Warning: Failed to load image ${imagePath.split('/').pop()}`);
                this.imageManager.removeImage(imagePath);
                
                // Try next image if available
                if (this.imageManager.hasImages()) {
                    setTimeout(() => this.showNextImage(), 100);
                } else {
                    this.elements.currentImage.style.display = 'none';
                    this.elements.noImagesMessage.style.display = 'block';
                    this.updateStatus('Error: No valid images remaining');
                }
            };

            this.elements.currentImage.onload = () => {
                this.elements.currentImage.classList.add('fade-in');
                this.elements.noImagesMessage.style.display = 'none';
                
                // Remove fade class after animation
                setTimeout(() => {
                    this.elements.currentImage.classList.remove('fade-in');
                }, 300);
                
                this.updateImageInfo(imagePath);
            };

            this.elements.currentImage.src = `file://${imagePath}`;
            this.elements.currentImage.style.display = 'block';
        } catch (error) {
            console.error('Error showing next image:', error);
            this.updateStatus('Error: Failed to display image');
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
        
        this.updateStatus(`State: ${this.stateManager.getCurrentStateMessage()}`);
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
        
        this.updateStatus('Challenge completed!');
        
        // Show completion message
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

    updateStatus(message) {
        this.elements.currentStatus.textContent = message;
    }

    updateImageInfo(imagePath) {
        try {
            const filename = imagePath.split('/').pop();
            this.elements.imageInfo.textContent = `Current: ${filename}`;
        } catch (error) {
            console.error('Error updating image info:', error);
            this.elements.imageInfo.textContent = 'Current: Unknown';
        }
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
        }, 100); // Update every 100ms for smooth countdown
    }
    
    stopStateCountdown() {
        if (this.stateCountdownInterval) {
            clearInterval(this.stateCountdownInterval);
            this.stateCountdownInterval = null;
        }
        this.elements.stateCountdown.textContent = '';
    }

    // Cleanup method for proper resource management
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
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
    }
}

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.challengeApp = new ChallengeApp();
        
        // Add cleanup on window unload
        window.addEventListener('beforeunload', () => {
            if (window.challengeApp) {
                window.challengeApp.destroy();
            }
        });
    } catch (error) {
        console.error('Failed to start application:', error);
        document.body.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #000; color: #fff; font-family: Arial, sans-serif;">
                <div style="text-align: center;">
                    <h1>Application Error</h1>
                    <p>Failed to start the 5-Minute Challenge application.</p>
                    <p>Please refresh the page or contact support if the problem persists.</p>
                    <button onclick="location.reload()" style="padding: 1rem 2rem; font-size: 1rem; margin-top: 1rem;">Reload Application</button>
                </div>
            </div>
        `;
    }
});