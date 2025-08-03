const TimerController = require('../src/TimerController');

describe('TimerController', () => {
    let timerController;
    let onStateChange;
    let onTimeUpdate;
    let onComplete;

    beforeEach(() => {
        onStateChange = jest.fn();
        onTimeUpdate = jest.fn();
        onComplete = jest.fn();
        timerController = new TimerController(onStateChange, onTimeUpdate, onComplete);
        jest.clearAllTimers();
    });

    afterEach(() => {
        if (timerController.isActive()) {
            timerController.stop();
        }
        jest.clearAllTimers();
    });

    describe('Initialization', () => {
        test('should initialize with correct default values', () => {
            expect(timerController.getTimeRemaining()).toBe(300);
            expect(timerController.getFormattedTime()).toBe('5:00');
            expect(timerController.isActive()).toBe(false);
        });
    });

    describe('Timer Operations', () => {
        test('should start timer correctly', () => {
            timerController.start();
            expect(timerController.isActive()).toBe(true);
            expect(onStateChange).toHaveBeenCalledWith('hands_off');
        });

        test('should not restart if already running', () => {
            timerController.start();
            onStateChange.mockClear();
            timerController.start();
            expect(onStateChange).not.toHaveBeenCalled();
        });

        test('should pause and resume correctly', () => {
            timerController.start();
            timerController.pause();
            expect(timerController.isActive()).toBe(false);
            
            timerController.resume();
            expect(timerController.isActive()).toBe(true);
        });

        test('should stop timer correctly', () => {
            timerController.start();
            timerController.stop();
            expect(timerController.isActive()).toBe(false);
            expect(timerController.getTimeRemaining()).toBe(300);
            expect(onStateChange).toHaveBeenLastCalledWith('hands_off');
        });
    });

    describe('Burst Schedule Generation', () => {
        test('should generate correct number of bursts', () => {
            timerController.generateBurstSchedule();
            const schedule = timerController.getBurstSchedule();
            expect(schedule).toHaveLength(10); // 9 regular + 1 final countdown
        });

        test('should always include final countdown at correct time', () => {
            timerController.generateBurstSchedule();
            const schedule = timerController.getBurstSchedule();
            const finalCountdown = schedule.find(burst => burst.type === 'final_countdown');
            
            expect(finalCountdown).toBeDefined();
            expect(finalCountdown.startTime).toBe(280);
            expect(finalCountdown.duration).toBe(20);
        });

        test('should generate regular and bonus strokes', () => {
            // Test multiple generations to account for randomness
            let validDistribution = false;
            
            for (let attempt = 0; attempt < 10; attempt++) {
                timerController.generateBurstSchedule();
                const schedule = timerController.getBurstSchedule();
                const regularBursts = schedule.filter(burst => burst.type !== 'final_countdown');
                
                const strokes = regularBursts.filter(burst => burst.type === 'stroke');
                const bonusStrokes = regularBursts.filter(burst => burst.type === 'bonus_stroke');
                
                expect(strokes.length + bonusStrokes.length).toBe(9);
                
                // With 25% probability, we should eventually get valid distribution
                if (strokes.length >= 6 && bonusStrokes.length >= 2) {
                    validDistribution = true;
                    break;
                }
            }
            
            // At least one attempt should produce the expected distribution
            expect(validDistribution).toBe(true);
        });

        test('should have correct durations for different burst types', () => {
            timerController.generateBurstSchedule();
            const schedule = timerController.getBurstSchedule();
            
            schedule.forEach(burst => {
                switch (burst.type) {
                    case 'stroke':
                        expect(burst.duration).toBe(10);
                        break;
                    case 'bonus_stroke':
                        expect(burst.duration).toBe(20);
                        break;
                    case 'final_countdown':
                        expect(burst.duration).toBe(20);
                        break;
                }
            });
        });

        test('should sort bursts by start time', () => {
            timerController.generateBurstSchedule();
            const schedule = timerController.getBurstSchedule();
            
            for (let i = 1; i < schedule.length; i++) {
                expect(schedule[i].startTime).toBeGreaterThanOrEqual(schedule[i-1].startTime);
            }
        });

        test('should distribute bursts within first 280 seconds', () => {
            timerController.generateBurstSchedule();
            const schedule = timerController.getBurstSchedule();
            const regularBursts = schedule.filter(burst => burst.type !== 'final_countdown');
            
            regularBursts.forEach(burst => {
                expect(burst.startTime).toBeLessThan(280);
                expect(burst.startTime).toBeGreaterThanOrEqual(0);
            });
        });
    });

    describe('Time Formatting', () => {
        test('should format time correctly', () => {
            expect(timerController.getFormattedTime()).toBe('5:00');
            
            // Simulate time passage
            timerController.timeRemaining = 299;
            expect(timerController.getFormattedTime()).toBe('4:59');
            
            timerController.timeRemaining = 61;
            expect(timerController.getFormattedTime()).toBe('1:01');
            
            timerController.timeRemaining = 9;
            expect(timerController.getFormattedTime()).toBe('0:09');
            
            timerController.timeRemaining = 0;
            expect(timerController.getFormattedTime()).toBe('0:00');
        });

        test('should handle fractional seconds', () => {
            timerController.timeRemaining = 59.7;
            expect(timerController.getFormattedTime()).toBe('0:59');
            
            timerController.timeRemaining = 60.3;
            expect(timerController.getFormattedTime()).toBe('1:00');
        });
    });

    describe('Burst State Detection', () => {
        beforeEach(() => {
            timerController.generateBurstSchedule();
        });

        test('should detect when in burst correctly', () => {
            const schedule = timerController.getBurstSchedule();
            const firstBurst = schedule[0];
            
            // Before burst
            expect(timerController.isInBurst(firstBurst.startTime - 1)).toBe(false);
            
            // During burst
            expect(timerController.isInBurst(firstBurst.startTime + 1)).toBe(true);
            
            // After burst
            expect(timerController.isInBurst(firstBurst.startTime + firstBurst.duration + 1)).toBe(false);
        });

        test('should handle burst edge cases', () => {
            const schedule = timerController.getBurstSchedule();
            const firstBurst = schedule[0];
            
            // Exactly at start time
            expect(timerController.isInBurst(firstBurst.startTime)).toBe(true);
            
            // Exactly at end time
            expect(timerController.isInBurst(firstBurst.startTime + firstBurst.duration)).toBe(false);
        });
    });

    describe('Timer Tick Simulation', () => {
        test('should update time remaining on tick', () => {
            timerController.start();
            
            // Fast forward time
            jest.advanceTimersByTime(1000);
            
            expect(onTimeUpdate).toHaveBeenCalled();
            expect(timerController.getTimeRemaining()).toBeLessThan(300);
        });

        test('should complete when time reaches zero', () => {
            // Set up a very short timer for testing
            timerController.totalDuration = 1;
            timerController.timeRemaining = 1;
            timerController.start();
            
            // Fast forward past completion
            jest.advanceTimersByTime(2000);
            
            expect(onComplete).toHaveBeenCalled();
            expect(timerController.isActive()).toBe(false);
        });

        test('should not tick when paused', () => {
            timerController.start();
            timerController.pause();
            onTimeUpdate.mockClear();
            
            jest.advanceTimersByTime(1000);
            
            expect(onTimeUpdate).not.toHaveBeenCalled();
        });
    });

    describe('State Change Logic', () => {
        test('should trigger state changes at correct times', () => {
            // Mock a simple burst schedule for testing
            timerController.burstSchedule = [{
                startTime: 10,
                duration: 5,
                type: 'stroke'
            }];
            timerController.currentBurstIndex = 0;
            
            // Before burst
            timerController.checkBurstStates(5);
            expect(onStateChange).toHaveBeenLastCalledWith('hands_off');
            
            // During burst
            onStateChange.mockClear();
            timerController.checkBurstStates(12);
            expect(onStateChange).toHaveBeenCalledWith('stroke');
            
            // After burst
            onStateChange.mockClear();
            timerController.checkBurstStates(16);
            expect(onStateChange).toHaveBeenCalledWith('hands_off');
        });
    });

    describe('Edge Cases', () => {
        test('should handle multiple pause/resume cycles', () => {
            timerController.start();
            
            timerController.pause();
            timerController.resume();
            timerController.pause();
            timerController.resume();
            
            expect(timerController.isActive()).toBe(true);
        });

        test('should handle stop during pause', () => {
            timerController.start();
            timerController.pause();
            timerController.stop();
            
            expect(timerController.isActive()).toBe(false);
            expect(timerController.getTimeRemaining()).toBe(300);
        });

        test('should not allow pause when not running', () => {
            const wasActive = timerController.isActive();
            timerController.pause();
            expect(timerController.isActive()).toBe(wasActive);
        });

        test('should not allow resume when not paused', () => {
            timerController.start();
            const wasActive = timerController.isActive();
            timerController.resume();
            expect(timerController.isActive()).toBe(wasActive);
        });
    });
});