class AudioPlayer {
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
            // Create AudioContext (requires user interaction)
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
            // Create noise for percussive "fap" sound
            const bufferSize = this.audioContext.sampleRate * duration / 1000;
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const output = buffer.getChannelData(0);
            
            // Generate filtered noise that sounds like a "fap"
            for (let i = 0; i < bufferSize; i++) {
                // Create dampened noise that decays quickly
                const decay = Math.exp(-i / (bufferSize * 0.1)); // Quick decay
                const noise = (Math.random() * 2 - 1) * decay;
                
                // Add some low frequency thump
                const thump = Math.sin(2 * Math.PI * frequency * i / this.audioContext.sampleRate) * decay * 0.5;
                
                output[i] = (noise * 0.3 + thump * 0.7) * this.volume;
            }
            
            // Create buffer source
            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            const filterNode = this.audioContext.createBiquadFilter();
            
            source.buffer = buffer;
            
            // Low-pass filter to make it sound more muffled/organic
            filterNode.type = 'lowpass';
            filterNode.frequency.setValueAtTime(800, this.audioContext.currentTime);
            filterNode.Q.setValueAtTime(0.5, this.audioContext.currentTime);
            
            // Connect nodes
            source.connect(gainNode);
            gainNode.connect(filterNode);
            filterNode.connect(this.audioContext.destination);
            
            // Quick attack, fast decay envelope for percussive sound
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(1, this.audioContext.currentTime + 0.005); // Very quick attack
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

        // Play first beep immediately
        this.playBeep();
        this.beepCount++;

        // Set up interval for subsequent beeps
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

    calculateExpectedBeeps(interval, duration) {
        return Math.floor(duration / interval);
    }

    getAudioContextState() {
        return this.audioContext ? this.audioContext.state : 'not-initialized';
    }
}

module.exports = AudioPlayer;