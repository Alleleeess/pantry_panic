const foods = {
    fruits: ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒'],
    veggies: ['🥦', '🥕', '🌽', '🥬', '🍆', '🌶️'],
    dairy: ['🧀', '🥛', '🧈', '🍦', '🥚'],
    snacks: ['🍪', '🍩', '🍫', '🍬', '🍿']
};

let score = 0;
let timer = 60;
let level = 1;
let lives = 3;
let gameInterval, timerInterval;
let isPlaying = false;
let itemsSorted = 0;
let itemsToNextLevel = 10;

// Audio
const bgMusic = document.getElementById('bgMusic');
const buzzSound = document.getElementById('buzzSound');
const successSound = document.getElementById('successSound');

// Elements
const gameArea = document.getElementById('gameArea');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const livesDisplay = document.getElementById('lives');

startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);

function startGame() {
    if (isPlaying) return;
    isPlaying = true;
    score = 0;
    timer = 60;
    level = 1;
    lives = 3;
    itemsSorted = 0;
    
    bgMusic.currentTime = 0;
    bgMusic.play().catch(e => console.log("Audio play blocked until interaction"));
    
    document.getElementById('instructions').style.display = 'none';
    document.getElementById('startMessage').style.display = 'none';
    startBtn.disabled = true;
    
    updateDisplay();
    spawnFood();
    gameInterval = setInterval(spawnFood, 1800);
    timerInterval = setInterval(updateTimer, 1000);
}

function spawnFood() {
    if (!isPlaying) return;
    
    const categories = Object.keys(foods);
    const cat = categories[Math.floor(Math.random() * categories.length)];
    const emoji = foods[cat][Math.floor(Math.random() * foods[cat].length)];
    
    const foodEl = document.createElement('div');
    foodEl.className = 'falling-food';
    foodEl.textContent = emoji;
    foodEl.dataset.category = cat;
    foodEl.style.left = Math.random() * (gameArea.offsetWidth - 50) + 'px';
    foodEl.style.top = '-50px';
    
    gameArea.appendChild(foodEl);
    
    let posY = -50;
    const fallSpeed = 0.8 + (level * 0.2);
    
    const fall = setInterval(() => {
        if (!isPlaying) { clearInterval(fall); return; }
        if (foodEl.classList.contains('dragging')) return;
        
        posY += fallSpeed;
        foodEl.style.top = posY + 'px';
        
        if (posY > gameArea.offsetHeight) {
            clearInterval(fall);
            if (foodEl.parentNode) {
                foodEl.remove();
                handleMistake();
            }
        }
    }, 16);

    foodEl.addEventListener('mousedown', initDrag);
    foodEl.addEventListener('touchstart', initDrag, {passive: false});
}

function handleMistake() {
    lives--;
    buzzSound.play();
    gameArea.classList.add('shake');
    setTimeout(() => gameArea.classList.remove('shake'), 400);
    updateDisplay();
    if (lives <= 0) endGame();
}

function updateDisplay() {
    document.getElementById('score').textContent = score;
    document.getElementById('timer').textContent = timer;
    document.getElementById('level').textContent = level;
    livesDisplay.textContent = '❤️'.repeat(lives);
    document.getElementById('progress').style.width = (itemsSorted / itemsToNextLevel * 100) + '%';
}

function updateTimer() {
    timer--;
    if (timer <= 0) endGame();
    updateDisplay();
}

function endGame() {
    isPlaying = false;
    clearInterval(gameInterval);
    clearInterval(timerInterval);
    bgMusic.pause();
    
    document.getElementById('startMessage').style.display = 'block';
    document.getElementById('startMessage').innerHTML = `GAME OVER!<br>Score: ${score}`;
    startBtn.disabled = false;
}

function resetGame() {
    location.reload(); 
}

// Drag and Drop Logic
let currentItem = null;

function initDrag(e) {
    e.preventDefault();
    currentItem = e.target;
    currentItem.classList.add('dragging');
    
    const move = (event) => {
        const clientX = event.touches ? event.touches[0].clientX : event.clientX;
        const clientY = event.touches ? event.touches[0].clientY : event.clientY;
        const rect = gameArea.getBoundingClientRect();
        currentItem.style.left = (clientX - rect.left - 25) + 'px';
        currentItem.style.top = (clientY - rect.top - 25) + 'px';
    };
    
    const drop = (event) => {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', drop);
        document.removeEventListener('touchmove', move);
        document.removeEventListener('touchend', drop);
        
        const clientX = event.changedTouches ? event.changedTouches[0].clientX : event.clientX;
        const clientY = event.changedTouches ? event.changedTouches[0].clientY : event.clientY;
        
        checkDrop(clientX, clientY);
    };

    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', drop);
    document.addEventListener('touchmove', move, {passive: false});
    document.addEventListener('touchend', drop);
}

function checkDrop(x, y) {
    let matched = false;
    const shelves = document.querySelectorAll('.shelf');
    
    shelves.forEach(shelf => {
        const rect = shelf.getBoundingClientRect();
        if (x > rect.left && x < rect.right && y > rect.top && y < rect.bottom) {
            if (shelf.dataset.category === currentItem.dataset.category) {
                successSound.play();
                score += 10;
                itemsSorted++;
                shelf.querySelector('.shelf-items').textContent += currentItem.textContent;
                currentItem.remove();
                matched = true;
                if (itemsSorted >= itemsToNextLevel) levelUp();
            } else {
                handleMistake();
                currentItem.classList.remove('dragging');
            }
        }
    });

    if (!matched && currentItem) currentItem.classList.remove('dragging');
    updateDisplay();
}

function levelUp() {
    level++;
    itemsSorted = 0;
    itemsToNextLevel += 5;
    timer += 10;
    clearInterval(gameInterval);
    gameInterval = setInterval(spawnFood, Math.max(800, 1800 - (level * 150)));
}