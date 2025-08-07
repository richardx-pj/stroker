class ImageManager {
    constructor() {
        this.imagePaths = [];
        this.shuffledPaths = [];
        this.currentIndex = 0;
        this.usedImages = new Set();
    }

    setImages(paths) {
        this.imagePaths = [...paths];
        this.reset();
    }

    addImages(paths) {
        this.imagePaths.push(...paths);
        this.reset();
    }

    removeImage(path) {
        const index = this.imagePaths.indexOf(path);
        if (index > -1) {
            this.imagePaths.splice(index, 1);
            this.reset();
        }
    }

    reset() {
        this.shuffledPaths = this.shuffleArray([...this.imagePaths]);
        this.currentIndex = 0;
        this.usedImages.clear();
    }

    getNextImage() {
        if (this.imagePaths.length === 0) {
            return null;
        }

        if (this.usedImages.size === this.imagePaths.length) {
            this.reset();
        }

        if (this.currentIndex >= this.shuffledPaths.length) {
            this.shuffledPaths = this.shuffleArray([...this.imagePaths]);
            this.currentIndex = 0;
        }

        const imagePath = this.shuffledPaths[this.currentIndex];
        this.usedImages.add(imagePath);
        this.currentIndex++;

        return imagePath;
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
        return this.imagePaths.length;
    }

    getAllImages() {
        return [...this.imagePaths];
    }

    hasImages() {
        return this.imagePaths.length > 0;
    }

    validateImagePath(path) {
        const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
        const extension = path.toLowerCase().substring(path.lastIndexOf('.'));
        return validExtensions.includes(extension);
    }
}

module.exports = ImageManager;