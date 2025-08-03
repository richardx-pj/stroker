class TimerController {
    constructor(onStateChange, onTimeUpdate, onComplete) {
        this.onStateChange = onStateChange;
        this.onTimeUpdate = onTimeUpdate;
        this.onComplete = onComplete;
        
        this.totalDuration = 300; // 5 minutes in seconds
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
        
        // Final countdown is always the last 20 seconds (280-300)
        this.burstSchedule.push({
            startTime: 280,
            duration: 20,
            type: 'final_countdown'
        });

        // Generate 9 regular bursts in the first 280 seconds
        const availableTime = 280;
        const burstCount = 9;
        
        // Calculate intervals for bursts
        const interval = availableTime / burstCount;
        
        for (let i = 0; i < burstCount; i++) {
            const startTime = Math.floor(i * interval);
            
            // 25% chance for bonus stroke (20s), 75% chance for regular stroke (10s)
            const isBonus = Math.random() < 0.25;
            const duration = isBonus ? 20 : 10;
            const type = isBonus ? 'bonus_stroke' : 'stroke';
            
            this.burstSchedule.push({
                startTime,
                duration,
                type
            });
        }

        // Sort by start time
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
        }, 100); // Update every 100ms for smooth timing
        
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
        
        // Check for burst state changes
        this.checkBurstStates(elapsed);
        
        // Check if timer is complete
        if (this.timeRemaining <= 0) {
            this.stop();
            this.onComplete();
        }
    }

    checkBurstStates(elapsed) {
        // Check if we need to start a new burst
        if (this.currentBurstIndex < this.burstSchedule.length) {
            const currentBurst = this.burstSchedule[this.currentBurstIndex];
            const burstEndTime = currentBurst.startTime + currentBurst.duration;
            
            // Start burst
            if (elapsed >= currentBurst.startTime && elapsed < burstEndTime) {
                this.onStateChange(currentBurst.type);
                return;
            }
            
            // End burst and move to next
            if (elapsed >= burstEndTime) {
                this.currentBurstIndex++;
                this.onStateChange('hands_off');
                return;
            }
        }
        
        // Default state when not in any burst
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

module.exports = TimerController;