// Global variables
let files = [];
let musicFile = null;
let selectedItems = new Set();
let montageActive = false;
let currentIndex = 0;
let montageTimeout;
let backgroundMusic;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
});

/**
 * Initialize all event listeners
 */
function initializeEventListeners() {
    // File input handlers
    document.getElementById('fileInput').addEventListener('change', handleFileInput);
    document.getElementById('musicInput').addEventListener('change', handleMusicInput);
    
    // Drag and drop functionality
    setupDragAndDrop();
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

/**
 * Setup drag and drop functionality for the file grid
 */
function setupDragAndDrop() {
    const fileGrid = document.getElementById('fileGrid');
    
    fileGrid.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileGrid.classList.add('drag-over');
    });
    
    fileGrid.addEventListener('dragleave', (e) => {
        e.preventDefault();
        fileGrid.classList.remove('drag-over');
    });
    
    fileGrid.addEventListener('drop', (e) => {
        e.preventDefault();
        fileGrid.classList.remove('drag-over');
        
        const droppedFiles = Array.from(e.dataTransfer.files).filter(file => 
            file.type.startsWith('image/') || file.type.startsWith('video/')
        );
        
        if (droppedFiles.length > 0) {
            addFiles(droppedFiles);
        }
    });
}

/**
 * Handle file input change event
 * @param {Event} e - The change event
 */
function handleFileInput(e) {
    addFiles(Array.from(e.target.files));
}

/**
 * Handle music input change event
 * @param {Event} e - The change event
 */
function handleMusicInput(e) {
    musicFile = e.target.files[0];
    updateStartButton();
}

/**
 * Add new files to the files array
 * @param {File[]} newFiles - Array of new files to add
 */
function addFiles(newFiles) {
    const defaultDuration = parseFloat(document.getElementById('defaultTiming').value) || 3;
    
    newFiles.forEach(file => {
        const fileObj = {
            file: file,
            id: Date.now() + Math.random(),
            duration: file.type.startsWith('video/') ? 'video' : defaultDuration,
            preview: null
        };
        
        // Create preview
        createFilePreview(fileObj);
        files.push(fileObj);
    });
    
    renderFiles();
}

/**
 * Create a preview for a file object
 * @param {Object} fileObj - The file object to create preview for
 */
function createFilePreview(fileObj) {
    if (fileObj.file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            fileObj.preview = e.target.result;
            renderFiles();
        };
        reader.readAsDataURL(fileObj.file);
    } else if (fileObj.file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () => {
            video.currentTime = Math.min(2, video.duration / 2);
        };
        video.onseeked = () => {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0);
            fileObj.preview = canvas.toDataURL();
            renderFiles();
        };
        video.src = URL.createObjectURL(fileObj.file);
    }
}

/**
 * Render all files in the file grid
 */
function renderFiles() {
    const grid = document.getElementById('fileGrid');
    grid.innerHTML = '';
    
    if (files.length === 0) {
        grid.innerHTML = '<div class="status-message">Drag and drop files here or use the file input above</div>';
        return;
    }
    
    files.forEach((fileObj, index) => {
        const item = createFileItem(fileObj, index);
        grid.appendChild(item);
    });
    
    updateStartButton();
}

/**
 * Create a file item element
 * @param {Object} fileObj - The file object
 * @param {number} index - The index of the file
 * @returns {HTMLElement} The file item element
 */
function createFileItem(fileObj, index) {
    const item = document.createElement('div');
    item.className = 'file-item';
    item.draggable = true;
    item.dataset.id = fileObj.id;
    
    if (selectedItems.has(fileObj.id)) {
        item.classList.add('selected');
    }
    
    const preview = fileObj.preview ? 
        `<img class="file-preview" src="${fileObj.preview}" alt="preview">` :
        `<div class="file-preview">📄</div>`;
    
    const duration = fileObj.duration === 'video' ? 'Video' : `${fileObj.duration}s`;
    
    item.innerHTML = `
        ${preview}
        <div class="file-name">${fileObj.file.name}</div>
        <div class="file-timing">${duration}</div>
        <button class="remove-btn" onclick="removeFile('${fileObj.id}')">×</button>
    `;
    
    // Add event listeners
    setupFileItemEvents(item, fileObj, index);
    
    return item;
}

/**
 * Setup event listeners for a file item
 * @param {HTMLElement} item - The file item element
 * @param {Object} fileObj - The file object
 * @param {number} index - The index of the file
 */
function setupFileItemEvents(item, fileObj, index) {
    item.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-btn')) return;
        toggleSelection(fileObj.id);
    });
    
    item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', index);
        item.classList.add('dragging');
    });
    
    item.addEventListener('dragend', () => {
        item.classList.remove('dragging');
    });
    
    item.addEventListener('dragover', (e) => {
        e.preventDefault();
    });
    
    item.addEventListener('drop', (e) => {
        e.preventDefault();
        const draggedIndex = parseInt(e.dataTransfer.getData('text/plain'));
        const dropIndex = index;
        
        if (draggedIndex !== dropIndex) {
            const draggedItem = files.splice(draggedIndex, 1)[0];
            files.splice(dropIndex, 0, draggedItem);
            renderFiles();
        }
    });
}

/**
 * Toggle selection of a file item
 * @param {string} id - The ID of the file to toggle
 */
function toggleSelection(id) {
    if (selectedItems.has(id)) {
        selectedItems.delete(id);
    } else {
        selectedItems.add(id);
    }
    renderFiles();
}

/**
 * Select all files
 */
function selectAll() {
    selectedItems.clear();
    files.forEach(file => selectedItems.add(file.id));
    renderFiles();
}

/**
 * Clear all selections
 */
function clearSelection() {
    selectedItems.clear();
    renderFiles();
}

/**
 * Remove a specific file
 * @param {string} id - The ID of the file to remove
 */
function removeFile(id) {
    files = files.filter(file => file.id !== id);
    selectedItems.delete(id);
    renderFiles();
}

/**
 * Clear all files
 */
function clearAll() {
    files = [];
    selectedItems.clear();
    renderFiles();
}

/**
 * Apply custom timing to selected items
 */
function applyCustomTiming() {
    const customDuration = parseFloat(document.getElementById('customTiming').value);
    
    if (!customDuration || selectedItems.size === 0) {
        alert('Please enter a valid duration and select at least one item.');
        return;
    }
    
    files.forEach(file => {
        if (selectedItems.has(file.id) && file.duration !== 'video') {
            file.duration = customDuration;
        }
    });
    
    renderFiles();
}

/**
 * Update the start button state
 */
function updateStartButton() {
    const startBtn = document.getElementById('startBtn');
    startBtn.disabled = files.length === 0;
}

/**
 * Start the montage
 */
async function startMontage() {
    if (files.length === 0) return;
    
    montageActive = true;
    currentIndex = 0;
    document.getElementById('montageDisplay').style.display = 'flex';
    
    // Start background music
    if (musicFile) {
        backgroundMusic = new Audio(URL.createObjectURL(musicFile));
        backgroundMusic.loop = true;
        try {
            await backgroundMusic.play();
        } catch (e) {
            console.log('Autoplay prevented, music will start when user interacts');
        }
    }
    
    showNextItem();
}

/**
 * Show the next item in the montage
 */
function showNextItem() {
    if (!montageActive || currentIndex >= files.length) {
        stopMontage();
        return;
    }
    
    const fileObj = files[currentIndex];
    updateProgressBar();
    
    if (fileObj.file.type.startsWith('image/')) {
        showImage(fileObj);
    } else if (fileObj.file.type.startsWith('video/')) {
        showVideo(fileObj);
    }
}

/**
 * Update the progress bar
 */
function updateProgressBar() {
    const progressFill = document.getElementById('progressFill');
    const progress = ((currentIndex + 1) / files.length) * 100;
    progressFill.style.width = progress + '%';
}

/**
 * Show an image in the montage
 * @param {Object} fileObj - The file object containing the image
 */
function showImage(fileObj) {
    const img = document.getElementById('montageImage');
    const video = document.getElementById('montageVideo');
    
    // Hide and pause video
    video.style.display = 'none';
    video.pause();
    
    // Show image
    img.src = URL.createObjectURL(fileObj.file);
    img.style.display = 'block';
    img.classList.remove('visible');
    
    // Fade in
    setTimeout(() => {
        img.classList.add('visible');
    }, 50);
    
    // Schedule next item
    montageTimeout = setTimeout(() => {
        img.classList.remove('visible');
        setTimeout(() => {
            currentIndex++;
            showNextItem();
        }, 1000); // Wait for fade out
    }, fileObj.duration * 1000);
}

/**
 * Show a video in the montage
 * @param {Object} fileObj - The file object containing the video
 */
function showVideo(fileObj) {
    const img = document.getElementById('montageImage');
    const video = document.getElementById('montageVideo');
    
    // Hide image
    img.style.display = 'none';
    
    // Show video
    video.src = URL.createObjectURL(fileObj.file);
    video.style.display = 'block';
    video.classList.remove('visible');
    
    // Fade in
    setTimeout(() => {
        video.classList.add('visible');
    }, 50);
    
    video.onended = () => {
        video.classList.remove('visible');
        setTimeout(() => {
            currentIndex++;
            showNextItem();
        }, 1000); // Wait for fade out
    };
    
    video.play().catch(e => console.log('Video play failed:', e));
}

/**
 * Stop the montage
 */
function stopMontage() {
    montageActive = false;
    clearTimeout(montageTimeout);
    
    if (backgroundMusic) {
        backgroundMusic.pause();
        backgroundMusic = null;
    }
    
    const montageDisplay = document.getElementById('montageDisplay');
    const montageImage = document.getElementById('montageImage');
    const montageVideo = document.getElementById('montageVideo');
    const progressFill = document.getElementById('progressFill');
    
    montageDisplay.style.display = 'none';
    montageImage.style.display = 'none';
    montageVideo.style.display = 'none';
    montageVideo.pause();
    progressFill.style.width = '0%';
}

/**
 * Handle keyboard shortcuts
 * @param {KeyboardEvent} e - The keyboard event
 */
function handleKeyboardShortcuts(e) {
    if (montageActive && e.key === 'Escape') {
        stopMontage();
    }
}