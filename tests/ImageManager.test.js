const ImageManager = require('../src/ImageManager');

describe('ImageManager', () => {
    let imageManager;
    const sampleImages = [
        '/path/to/image1.jpg',
        '/path/to/image2.png',
        '/path/to/image3.gif',
        '/path/to/image4.bmp'
    ];

    beforeEach(() => {
        imageManager = new ImageManager();
    });

    describe('Image Management', () => {
        test('should initialize with empty image list', () => {
            expect(imageManager.getImageCount()).toBe(0);
            expect(imageManager.hasImages()).toBe(false);
            expect(imageManager.getAllImages()).toEqual([]);
        });

        test('should set images correctly', () => {
            imageManager.setImages(sampleImages);
            expect(imageManager.getImageCount()).toBe(4);
            expect(imageManager.hasImages()).toBe(true);
            expect(imageManager.getAllImages()).toEqual(sampleImages);
        });

        test('should add images to existing collection', () => {
            imageManager.setImages(sampleImages.slice(0, 2));
            imageManager.addImages(sampleImages.slice(2));
            expect(imageManager.getImageCount()).toBe(4);
            expect(imageManager.getAllImages()).toEqual(sampleImages);
        });

        test('should remove images correctly', () => {
            imageManager.setImages(sampleImages);
            imageManager.removeImage(sampleImages[1]);
            expect(imageManager.getImageCount()).toBe(3);
            expect(imageManager.getAllImages()).not.toContain(sampleImages[1]);
        });

        test('should handle removing non-existent image', () => {
            imageManager.setImages(sampleImages);
            const initialCount = imageManager.getImageCount();
            imageManager.removeImage('/non/existent/path.jpg');
            expect(imageManager.getImageCount()).toBe(initialCount);
        });
    });

    describe('Random Image Selection', () => {
        test('should return null when no images available', () => {
            expect(imageManager.getNextImage()).toBeNull();
        });

        test('should return images from the collection', () => {
            imageManager.setImages(sampleImages);
            const image = imageManager.getNextImage();
            expect(sampleImages).toContain(image);
        });

        test('should cycle through all images before repeating', () => {
            imageManager.setImages(sampleImages);
            const selectedImages = new Set();
            
            // Get images until we've seen all unique ones
            for (let i = 0; i < sampleImages.length; i++) {
                const image = imageManager.getNextImage();
                selectedImages.add(image);
            }
            
            expect(selectedImages.size).toBe(sampleImages.length);
            expect([...selectedImages].sort()).toEqual([...sampleImages].sort());
        });

        test('should reset and reshuffle after all images used', () => {
            imageManager.setImages(sampleImages);
            
            // Use all images once
            for (let i = 0; i < sampleImages.length; i++) {
                imageManager.getNextImage();
            }
            
            // Next image should be from the collection (reshuffled)
            const nextImage = imageManager.getNextImage();
            expect(sampleImages).toContain(nextImage);
        });

        test('should handle single image correctly', () => {
            const singleImage = ['/path/to/single.jpg'];
            imageManager.setImages(singleImage);
            
            expect(imageManager.getNextImage()).toBe(singleImage[0]);
            expect(imageManager.getNextImage()).toBe(singleImage[0]);
        });
    });

    describe('Shuffle Algorithm', () => {
        test('should shuffle array elements', () => {
            const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
            const shuffled = imageManager.shuffleArray(array);
            
            // Arrays should contain same elements
            expect(shuffled.sort((a, b) => a - b)).toEqual(array.sort((a, b) => a - b));
            expect(shuffled).toHaveLength(array.length);
            
            // Should be a valid permutation (all elements present)
            array.forEach(element => {
                expect(shuffled).toContain(element);
            });
        });

        test('should not modify original array', () => {
            const original = [...sampleImages];
            imageManager.shuffleArray(original);
            expect(original).toEqual(sampleImages);
        });

        test('should handle empty array', () => {
            const result = imageManager.shuffleArray([]);
            expect(result).toEqual([]);
        });

        test('should handle single element array', () => {
            const single = ['single'];
            const result = imageManager.shuffleArray(single);
            expect(result).toEqual(single);
        });
    });

    describe('Image Path Validation', () => {
        test('should validate supported image extensions', () => {
            expect(imageManager.validateImagePath('image.jpg')).toBe(true);
            expect(imageManager.validateImagePath('image.jpeg')).toBe(true);
            expect(imageManager.validateImagePath('image.png')).toBe(true);
            expect(imageManager.validateImagePath('image.gif')).toBe(true);
            expect(imageManager.validateImagePath('image.bmp')).toBe(true);
            expect(imageManager.validateImagePath('image.webp')).toBe(true);
        });

        test('should handle case insensitive extensions', () => {
            expect(imageManager.validateImagePath('image.JPG')).toBe(true);
            expect(imageManager.validateImagePath('image.PNG')).toBe(true);
            expect(imageManager.validateImagePath('image.GIF')).toBe(true);
        });

        test('should reject unsupported extensions', () => {
            expect(imageManager.validateImagePath('document.pdf')).toBe(false);
            expect(imageManager.validateImagePath('video.mp4')).toBe(false);
            expect(imageManager.validateImagePath('text.txt')).toBe(false);
            expect(imageManager.validateImagePath('noextension')).toBe(false);
        });

        test('should handle complex file paths', () => {
            expect(imageManager.validateImagePath('/home/user/images/photo.jpg')).toBe(true);
            expect(imageManager.validateImagePath('C:\\Users\\Name\\Pictures\\image.png')).toBe(true);
            expect(imageManager.validateImagePath('../relative/path/image.gif')).toBe(true);
        });
    });

    describe('Reset Functionality', () => {
        test('should reset internal state correctly', () => {
            imageManager.setImages(sampleImages);
            
            // Use some images
            imageManager.getNextImage();
            imageManager.getNextImage();
            
            imageManager.reset();
            
            // Should start fresh selection
            const image = imageManager.getNextImage();
            expect(sampleImages).toContain(image);
        });

        test('should reset when images are changed', () => {
            imageManager.setImages(sampleImages);
            imageManager.getNextImage(); // Use one image
            
            const newImages = ['/new/image1.jpg', '/new/image2.png'];
            imageManager.setImages(newImages);
            
            const nextImage = imageManager.getNextImage();
            expect(newImages).toContain(nextImage);
            expect(sampleImages).not.toContain(nextImage);
        });
    });
});