class StateManager {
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
                beepInterval: 500, // 0.5 seconds
                duration: 10000   // 10 seconds
            },
            bonus_stroke: {
                message: 'Bonus stroke',
                beepInterval: 500, // 0.5 seconds
                duration: 20000   // 20 seconds
            },
            final_countdown: {
                message: 'Final countdown',
                beepInterval: 300, // 0.3 seconds
                duration: 20000   // 20 seconds
            }
        };
    }

    setState(newState) {
        if (this.currentState === newState) return;
        
        // Clear any existing state timer
        if (this.stateTimer) {
            clearTimeout(this.stateTimer);
            this.stateTimer = null;
        }
        
        const previousState = this.currentState;
        this.currentState = newState;
        this.stateStartTime = Date.now();
        
        // Notify about state change
        this.onStateChange(newState, previousState);
        
        // Set timer for states with fixed duration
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

    getStateConfig(state) {
        return this.states[state] || null;
    }

    getAllStates() {
        return Object.keys(this.states);
    }

    isValidState(state) {
        return state in this.states;
    }

    getExpectedBeepCount() {
        const stateConfig = this.states[this.currentState];
        if (!stateConfig || !stateConfig.beepInterval || !stateConfig.duration) {
            return 0;
        }
        
        return Math.floor(stateConfig.duration / stateConfig.beepInterval);
    }
}

module.exports = StateManager;