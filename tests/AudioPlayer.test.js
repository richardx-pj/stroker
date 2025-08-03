const AudioPlayer = require('../src/AudioPlayer');

describe('AudioPlayer', () => {
    let audioPlayer;

    beforeEach(() => {
        audioPlayer = new AudioPlayer();
        jest.clearAllTimers();
    });

    afterEach(() => {
        audioPlayer.destroy();
        jest.clearAllTimers();
    });

    describe('Initialization', () => {
        test('should initialize with default values', () => {
            expect(audioPlayer.isInitialized).toBe(false);
            expect(audioPlayer.getVolume()).toBe(0.5);
            expect(audioPlayer.isPlaying()).toBe(false);
            expect(audioPlayer.getBeepCount()).toBe(0);
        });

        test('should initialize audio context successfully', async () => {
            const result = await audioPlayer.initialize();
            expect(result).toBe(true);
            expect(audioPlayer.isInitialized).toBe(true);
            expect(audioPlayer.audioContext).toBeDefined();
        });

        test('should handle audio context initialization failure', async () => {
            // Mock AudioContext to throw
            global.AudioContext = jest.fn(() => {
                throw new Error('Audio context failed');
            });

            const result = await audioPlayer.initialize();
            expect(result).toBe(false);
            expect(audioPlayer.isInitialized).toBe(false);
        });
    });

    describe('Volume Control', () => {
        test('should set volume within valid range', () => {
            audioPlayer.setVolume(0.8);
            expect(audioPlayer.getVolume()).toBe(0.8);

            audioPlayer.setVolume(0.0);
            expect(audioPlayer.getVolume()).toBe(0.0);

            audioPlayer.setVolume(1.0);
            expect(audioPlayer.getVolume()).toBe(1.0);
        });

        test('should clamp volume to valid range', () => {
            audioPlayer.setVolume(-0.5);
            expect(audioPlayer.getVolume()).toBe(0.0);

            audioPlayer.setVolume(1.5);
            expect(audioPlayer.getVolume()).toBe(1.0);
        });
    });

    describe('Beep Sound Creation', () => {
        beforeEach(async () => {
            await audioPlayer.initialize();
        });

        test('should create beep sound with default parameters', () => {
            const beep = audioPlayer.createBeepSound();
            expect(beep).toBeDefined();
            expect(beep.connect).toHaveBeenCalled();
            expect(beep.start).toHaveBeenCalled();
            expect(beep.stop).toHaveBeenCalled();
        });

        test('should create beep sound with custom parameters', () => {
            const beep = audioPlayer.createBeepSound(1000, 200);
            expect(beep).toBeDefined();
            expect(beep.frequency.setValueAtTime).toHaveBeenCalledWith(1000, expect.any(Number));
        });

        test('should return null when not initialized', () => {
            const uninitializedPlayer = new AudioPlayer();
            const beep = uninitializedPlayer.createBeepSound();
            expect(beep).toBeNull();
        });

        test('should handle sound creation errors', () => {
            // Mock oscillator creation to throw
            audioPlayer.audioContext.createOscillator = jest.fn(() => {
                throw new Error('Oscillator creation failed');
            });

            const beep = audioPlayer.createBeepSound();
            expect(beep).toBeNull();
        });
    });

    describe('Single Beep Playback', () => {
        beforeEach(async () => {
            await audioPlayer.initialize();
        });

        test('should play beep successfully', () => {
            const result = audioPlayer.playBeep();
            expect(result).toBe(true);
        });

        test('should play beep with custom parameters', () => {
            const result = audioPlayer.playBeep(1200, 150);
            expect(result).toBe(true);
        });

        test('should fail to play beep when not initialized', () => {
            const uninitializedPlayer = new AudioPlayer();
            const result = uninitializedPlayer.playBeep();
            expect(result).toBe(false);
        });
    });

    describe('Continuous Beeping', () => {
        beforeEach(async () => {
            await audioPlayer.initialize();
        });

        test('should start beeping at specified interval', () => {
            audioPlayer.startBeeping(1000);
            
            expect(audioPlayer.isPlaying()).toBe(true);
            expect(audioPlayer.getBeepCount()).toBe(1);
            
            // Advance timer and check for additional beeps
            jest.advanceTimersByTime(1000);
            expect(audioPlayer.getBeepCount()).toBe(2);
        });

        test('should respect maximum beep count', () => {
            audioPlayer.startBeeping(500, 3);
            
            expect(audioPlayer.getBeepCount()).toBe(1);
            
            jest.advanceTimersByTime(500);
            expect(audioPlayer.getBeepCount()).toBe(2);
            
            jest.advanceTimersByTime(500);
            expect(audioPlayer.getBeepCount()).toBe(3);
            
            // Should stop after reaching max count
            jest.advanceTimersByTime(500);
            expect(audioPlayer.getBeepCount()).toBe(3);
            expect(audioPlayer.isPlaying()).toBe(false);
        });

        test('should stop beeping when requested', () => {
            audioPlayer.startBeeping(1000);
            expect(audioPlayer.isPlaying()).toBe(true);
            
            audioPlayer.stopBeeping();
            expect(audioPlayer.isPlaying()).toBe(false);
            expect(audioPlayer.getBeepCount()).toBe(0);
        });

        test('should handle multiple start calls by stopping previous beeping', () => {
            audioPlayer.startBeeping(1000, 5);
            const firstBeepCount = audioPlayer.getBeepCount();
            
            audioPlayer.startBeeping(500, 3);
            expect(audioPlayer.getBeepCount()).toBe(1); // Reset on new start
        });

        test('should handle infinite beeping (no max count)', () => {
            audioPlayer.startBeeping(200);
            
            // Should continue beeping beyond any reasonable count
            for (let i = 0; i < 10; i++) {
                jest.advanceTimersByTime(200);
            }
            
            expect(audioPlayer.getBeepCount()).toBe(11); // Initial + 10 more
            expect(audioPlayer.isPlaying()).toBe(true);
        });
    });

    describe('Audio Context Management', () => {
        test('should resume suspended audio context', async () => {
            await audioPlayer.initialize();
            audioPlayer.audioContext.state = 'suspended';
            
            const result = await audioPlayer.resumeContext();
            expect(result).toBe(true);
            expect(audioPlayer.audioContext.resume).toHaveBeenCalled();
        });

        test('should handle resume when context is not suspended', async () => {
            await audioPlayer.initialize();
            audioPlayer.audioContext.state = 'running';
            
            const result = await audioPlayer.resumeContext();
            expect(result).toBe(true);
        });

        test('should handle resume context errors', async () => {
            await audioPlayer.initialize();
            audioPlayer.audioContext.state = 'suspended';
            audioPlayer.audioContext.resume = jest.fn().mockRejectedValue(new Error('Resume failed'));
            
            const result = await audioPlayer.resumeContext();
            expect(result).toBe(false);
        });

        test('should return correct audio context state', () => {
            expect(audioPlayer.getAudioContextState()).toBe('not-initialized');
            
            audioPlayer.initialize();
            expect(audioPlayer.getAudioContextState()).toBe('running');
        });
    });

    describe('Test Beep Functionality', () => {
        test('should perform test beep when initialized', async () => {
            await audioPlayer.initialize();
            const result = await audioPlayer.testBeep();
            expect(result).toBe(true);
        });

        test('should initialize and perform test beep when not initialized', async () => {
            const result = await audioPlayer.testBeep();
            expect(result).toBe(true);
            expect(audioPlayer.isInitialized).toBe(true);
        });

        test('should handle test beep failure', async () => {
            // Mock initialization to fail
            global.AudioContext = jest.fn(() => {
                throw new Error('Audio context failed');
            });
            
            const result = await audioPlayer.testBeep();
            expect(result).toBe(false);
        });
    });

    describe('Utility Functions', () => {
        test('should calculate expected beep count correctly', () => {
            expect(audioPlayer.calculateExpectedBeeps(500, 10000)).toBe(20);
            expect(audioPlayer.calculateExpectedBeeps(300, 20000)).toBe(66);
            expect(audioPlayer.calculateExpectedBeeps(1000, 5000)).toBe(5);
        });

        test('should handle edge cases in beep calculation', () => {
            expect(audioPlayer.calculateExpectedBeeps(1000, 999)).toBe(0);
            expect(audioPlayer.calculateExpectedBeeps(500, 500)).toBe(1);
            expect(audioPlayer.calculateExpectedBeeps(0, 1000)).toBe(Infinity);
        });
    });

    describe('Resource Cleanup', () => {
        test('should destroy audio context and clear timers', async () => {
            await audioPlayer.initialize();
            audioPlayer.startBeeping(1000);
            
            audioPlayer.destroy();
            
            expect(audioPlayer.isInitialized).toBe(false);
            expect(audioPlayer.isPlaying()).toBe(false);
            expect(audioPlayer.audioContext).toBeNull();
        });

        test('should handle destroy when not initialized', () => {
            expect(() => audioPlayer.destroy()).not.toThrow();
        });

        test('should stop beeping before destroying', async () => {
            await audioPlayer.initialize();
            audioPlayer.startBeeping(500);
            
            audioPlayer.destroy();
            
            // Timer should be cleared
            jest.advanceTimersByTime(1000);
            expect(audioPlayer.getBeepCount()).toBe(0);
        });
    });

    describe('Error Handling', () => {
        test('should handle beeping when audio context is null', () => {
            audioPlayer.audioContext = null;
            audioPlayer.isInitialized = true;
            
            const result = audioPlayer.playBeep();
            expect(result).toBe(false);
        });

        test('should handle various audio context errors gracefully', async () => {
            // Test different error scenarios
            const errorScenarios = [
                () => { throw new Error('Generic audio error'); },
                () => { throw new DOMException('NotAllowedError'); },
                () => { throw new TypeError('Invalid operation'); }
            ];

            for (const errorFn of errorScenarios) {
                global.AudioContext = jest.fn(errorFn);
                const player = new AudioPlayer();
                const result = await player.initialize();
                expect(result).toBe(false);
                player.destroy();
            }
        });
    });

    describe('Integration with Real Timing', () => {
        test('should maintain accurate beep timing', (done) => {
            // Use real timers for this test
            jest.useRealTimers();
            
            audioPlayer.initialize().then(() => {
                const startTime = Date.now();
                const interval = 100;
                let beepTimes = [];
                
                // Override playBeep to capture timing
                const originalPlayBeep = audioPlayer.playBeep;
                audioPlayer.playBeep = () => {
                    beepTimes.push(Date.now() - startTime);
                    return originalPlayBeep.call(audioPlayer);
                };
                
                audioPlayer.startBeeping(interval, 3);
                
                setTimeout(() => {
                    audioPlayer.stopBeeping();
                    
                    // Check timing accuracy (within 10ms tolerance)
                    expect(beepTimes).toHaveLength(3);
                    expect(beepTimes[0]).toBeLessThan(10);
                    expect(beepTimes[1]).toBeCloseTo(interval, -1);
                    expect(beepTimes[2]).toBeCloseTo(interval * 2, -1);
                    
                    jest.useFakeTimers();
                    done();
                }, interval * 3 + 50);
            });
        });
    });
});