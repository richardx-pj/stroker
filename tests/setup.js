// Test setup for Jest
global.window = {
    AudioContext: class {
        constructor() {
            this.state = 'running';
            this.currentTime = 0;
            this.destination = {};
        }
        
        createOscillator() {
            return {
                connect: jest.fn(),
                frequency: { setValueAtTime: jest.fn() },
                type: 'sine',
                start: jest.fn(),
                stop: jest.fn()
            };
        }
        
        createGain() {
            return {
                connect: jest.fn(),
                gain: {
                    setValueAtTime: jest.fn(),
                    linearRampToValueAtTime: jest.fn(),
                    exponentialRampToValueAtTime: jest.fn()
                }
            };
        }
        
        resume() {
            return Promise.resolve();
        }
        
        close() {
            return Promise.resolve();
        }
    },
    webkitAudioContext: null
};

global.window.webkitAudioContext = global.window.AudioContext;

global.AudioContext = global.window.AudioContext;
global.webkitAudioContext = global.window.AudioContext;

// Mock timers
jest.useFakeTimers();