const StateManager = require('../src/StateManager');

describe('StateManager', () => {
    let stateManager;
    let onStateChange;

    beforeEach(() => {
        onStateChange = jest.fn();
        stateManager = new StateManager(onStateChange);
        jest.clearAllTimers();
    });

    afterEach(() => {
        jest.clearAllTimers();
    });

    describe('Initialization', () => {
        test('should initialize with hands_off state', () => {
            expect(stateManager.getCurrentState()).toBe('hands_off');
            expect(stateManager.getCurrentStateMessage()).toBe('Hands off');
        });

        test('should have all required states defined', () => {
            const expectedStates = ['hands_off', 'stroke', 'bonus_stroke', 'final_countdown'];
            const allStates = stateManager.getAllStates();
            
            expectedStates.forEach(state => {
                expect(allStates).toContain(state);
            });
        });
    });

    describe('State Transitions', () => {
        test('should change state and notify callback', () => {
            stateManager.setState('stroke');
            
            expect(stateManager.getCurrentState()).toBe('stroke');
            expect(onStateChange).toHaveBeenCalledWith('stroke', 'hands_off');
        });

        test('should not change if setting same state', () => {
            stateManager.setState('hands_off');
            expect(onStateChange).not.toHaveBeenCalled();
        });

        test('should track previous state correctly', () => {
            stateManager.setState('stroke');
            onStateChange.mockClear();
            
            stateManager.setState('bonus_stroke');
            expect(onStateChange).toHaveBeenCalledWith('bonus_stroke', 'stroke');
        });
    });

    describe('State Messages', () => {
        test('should return correct messages for all states', () => {
            const expectedMessages = {
                'hands_off': 'Hands off',
                'stroke': 'Stroke',
                'bonus_stroke': 'Bonus stroke',
                'final_countdown': 'Final countdown'
            };

            Object.entries(expectedMessages).forEach(([state, message]) => {
                stateManager.setState(state);
                expect(stateManager.getCurrentStateMessage()).toBe(message);
            });
        });

        test('should handle unknown state gracefully', () => {
            stateManager.currentState = 'unknown_state';
            expect(stateManager.getCurrentStateMessage()).toBe('Unknown state');
        });
    });

    describe('Beep Configuration', () => {
        test('should return correct beep intervals', () => {
            const expectedIntervals = {
                'hands_off': null,
                'stroke': 500,
                'bonus_stroke': 500,
                'final_countdown': 300
            };

            Object.entries(expectedIntervals).forEach(([state, interval]) => {
                stateManager.setState(state);
                expect(stateManager.getCurrentStateBeepInterval()).toBe(interval);
            });
        });

        test('should correctly identify when beeping is required', () => {
            stateManager.setState('hands_off');
            expect(stateManager.shouldBeep()).toBe(false);

            stateManager.setState('stroke');
            expect(stateManager.shouldBeep()).toBe(true);

            stateManager.setState('bonus_stroke');
            expect(stateManager.shouldBeep()).toBe(true);

            stateManager.setState('final_countdown');
            expect(stateManager.shouldBeep()).toBe(true);
        });
    });

    describe('Timing Functions', () => {
        test('should track state elapsed time', () => {
            const startTime = Date.now();
            jest.spyOn(Date, 'now').mockReturnValue(startTime);
            
            stateManager.setState('stroke');
            
            jest.spyOn(Date, 'now').mockReturnValue(startTime + 5000);
            expect(stateManager.getStateElapsedTime()).toBe(5000);
            
            Date.now.mockRestore();
        });

        test('should calculate remaining time for timed states', () => {
            const startTime = Date.now();
            jest.spyOn(Date, 'now').mockReturnValue(startTime);
            
            stateManager.setState('stroke'); // 10 second duration
            
            jest.spyOn(Date, 'now').mockReturnValue(startTime + 3000);
            expect(stateManager.getStateRemainingTime()).toBe(7000);
            
            Date.now.mockRestore();
        });

        test('should return null for remaining time on untimed states', () => {
            stateManager.setState('hands_off');
            expect(stateManager.getStateRemainingTime()).toBeNull();
        });

        test('should not return negative remaining time', () => {
            const startTime = Date.now();
            jest.spyOn(Date, 'now').mockReturnValue(startTime);
            
            stateManager.setState('stroke');
            
            // Simulate time beyond state duration
            jest.spyOn(Date, 'now').mockReturnValue(startTime + 15000);
            expect(stateManager.getStateRemainingTime()).toBe(0);
            
            Date.now.mockRestore();
        });
    });

    describe('State Duration Management', () => {
        test('should auto-transition to hands_off after timed states', () => {
            stateManager.setState('stroke');
            
            // Fast forward past the duration
            jest.advanceTimersByTime(10001);
            
            expect(stateManager.getCurrentState()).toBe('hands_off');
            expect(onStateChange).toHaveBeenLastCalledWith('hands_off', 'stroke');
        });

        test('should handle different durations correctly', () => {
            const durations = {
                'stroke': 10000,
                'bonus_stroke': 20000,
                'final_countdown': 20000
            };

            Object.entries(durations).forEach(([state, duration]) => {
                stateManager.reset();
                onStateChange.mockClear();
                
                stateManager.setState(state);
                
                // Should not transition before duration
                jest.advanceTimersByTime(duration - 100);
                expect(stateManager.getCurrentState()).toBe(state);
                
                // Should transition after duration
                jest.advanceTimersByTime(200);
                expect(stateManager.getCurrentState()).toBe('hands_off');
            });
        });

        test('should not auto-transition hands_off state', () => {
            stateManager.setState('hands_off');
            
            jest.advanceTimersByTime(60000); // 1 minute
            
            expect(stateManager.getCurrentState()).toBe('hands_off');
        });

        test('should clear existing timer when setting new state', () => {
            stateManager.setState('stroke');
            stateManager.setState('bonus_stroke');
            
            // Should not transition from first state
            jest.advanceTimersByTime(10001);
            expect(stateManager.getCurrentState()).toBe('bonus_stroke');
            
            // Should transition from second state at correct time
            jest.advanceTimersByTime(20000);
            expect(stateManager.getCurrentState()).toBe('hands_off');
        });
    });

    describe('Expected Beep Count Calculation', () => {
        test('should calculate correct beep counts for different states', () => {
            const expectedCounts = {
                'stroke': 20,        // 10000ms / 500ms = 20
                'bonus_stroke': 40,  // 20000ms / 500ms = 40
                'final_countdown': 66 // floor(20000ms / 300ms) = 66
            };

            Object.entries(expectedCounts).forEach(([state, count]) => {
                stateManager.setState(state);
                expect(stateManager.getExpectedBeepCount()).toBe(count);
            });
        });

        test('should return 0 for hands_off state', () => {
            stateManager.setState('hands_off');
            expect(stateManager.getExpectedBeepCount()).toBe(0);
        });
    });

    describe('State Validation', () => {
        test('should validate known states', () => {
            expect(stateManager.isValidState('hands_off')).toBe(true);
            expect(stateManager.isValidState('stroke')).toBe(true);
            expect(stateManager.isValidState('bonus_stroke')).toBe(true);
            expect(stateManager.isValidState('final_countdown')).toBe(true);
        });

        test('should reject unknown states', () => {
            expect(stateManager.isValidState('invalid_state')).toBe(false);
            expect(stateManager.isValidState('')).toBe(false);
            expect(stateManager.isValidState(null)).toBe(false);
        });
    });

    describe('State Configuration Access', () => {
        test('should return state configuration for valid states', () => {
            const strokeConfig = stateManager.getStateConfig('stroke');
            expect(strokeConfig).toEqual({
                message: 'Stroke',
                beepInterval: 500,
                duration: 10000
            });
        });

        test('should return null for invalid states', () => {
            expect(stateManager.getStateConfig('invalid')).toBeNull();
        });
    });

    describe('Reset Functionality', () => {
        test('should reset to initial state', () => {
            stateManager.setState('stroke');
            stateManager.reset();
            
            expect(stateManager.getCurrentState()).toBe('hands_off');
            expect(stateManager.stateStartTime).toBeNull();
        });

        test('should clear any active timers on reset', () => {
            stateManager.setState('stroke');
            stateManager.reset();
            
            // Timer should be cleared, so no auto-transition should occur
            jest.advanceTimersByTime(15000);
            expect(stateManager.getCurrentState()).toBe('hands_off');
        });
    });

    describe('Mutual Exclusivity', () => {
        test('should only be in one state at a time', () => {
            const states = ['hands_off', 'stroke', 'bonus_stroke', 'final_countdown'];
            
            states.forEach(state => {
                stateManager.setState(state);
                expect(stateManager.getCurrentState()).toBe(state);
                
                // Ensure we're not in any other state
                states.forEach(otherState => {
                    if (otherState !== state) {
                        expect(stateManager.getCurrentState()).not.toBe(otherState);
                    }
                });
            });
        });
    });
});