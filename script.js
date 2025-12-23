// Инициализация Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();

let userId = tg.initDataUnsafe?.user?.id;
let userStars = 0;
let rainbowModeActive = false;
let botDrawingsAvailable = 0;

// Инициализация Canvas
const canvas = document.getElementById('drawingCanvas');
const ctx = canvas.getContext('2d');

// Установка размеров canvas
function resizeCanvas() {
    const container = canvas.parentElement;
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight * 0.6;
    redrawCanvas();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Переменные для рисования
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let currentColor = '#ff00ff';
let brushSize = 10;
let rainbowHue = 0;

// Функции рисования
function startDrawing(e) {
    isDrawing = true;
    [lastX, lastY] = getMousePos(e);
}

function draw(e) {
    if (!isDrawing) return;
    
    e.preventDefault();
    const [x, y] = getMousePos(e);
    
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    
    // Если активен радужный режим
    if (rainbowModeActive) {
        rainbowHue = (rainbowHue + 2) % 360;
        currentColor = `hsl(${rainbowHue}, 100%, 50%)`;
        updateColorButtons();
    }
    
    // Настройка стиля линии
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Неоновый эффект
    ctx.shadowBlur = 15;
    ctx.shadowColor = currentColor;
    
    ctx.stroke();
    
    [lastX, lastY] = [x, y];
}

function stopDrawing() {
    isDrawing = false;
    ctx.shadowBlur = 0;
}

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return [
        (e.clientX - rect.left) * scaleX,
        (e.clientY - rect.top) * scaleY
    ];
}

function redrawCanvas() {
    // Сохраняем текущее изображение при ресайзе
    // В реальном приложении здесь была бы логика сохранения состояния
}

// Обработчики событий
canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);

// Touch события для мобильных устройств
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    startDrawing(touch);
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    draw(touch);
});

canvas.addEventListener('touchend', stopDrawing);

// Управление цветами
document.querySelectorAll('.color-btn').forEach(button => {
    button.addEventListener('click', () => {
        currentColor = button.dataset.color;
        rainbowModeActive = false;
        updateColorButtons();
    });
});

function updateColorButtons() {
    document.querySelectorAll('.color-btn').forEach(button => {
        button.classList.toggle('active', button.dataset.color === currentColor);
    });
}

// Управление кистью
document.getElementById('brushSmall').addEventListener('click', () => {
    brushSize = 5;
    updateBrushButtons();
});

document.getElementById('brushMedium').addEventListener('click', () => {
    brushSize = 10;
    updateBrushButtons();
});

document.getElementById('brushLarge').addEventListener('click', () => {
    brushSize = 20;
    updateBrushButtons();
});

function updateBrushButtons() {
    ['brushSmall', 'brushMedium', 'brushLarge'].forEach((id, index) => {
        const button = document.getElementById(id);
        const sizes = [5, 10, 20];
        button.classList.toggle('active', brushSize === sizes[index]);
    });
}

// Ластик
document.getElementById('eraser').addEventListener('click', () => {
    const savedColor = currentColor;
    currentColor = '#111';
    ctx.shadowBlur = 0;
    setTimeout(() => {
        currentColor = savedColor;
    }, 100);
});

// Очистка холста
document.getElementById('clear').addEventListener('click', () => {
    if (confirm('Очистить весь рисунок?')) {
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
});

// Радужный режим
document.getElementById('rainbowMode').addEventListener('click', async () => {
    if (rainbowModeActive) {
        rainbowModeActive = false;
        document.getElementById('rainbowMode').classList.remove('rainbow-active');
        alert('🌈 Радужный режим выключен');
        return;
    }
    
    // Проверяем покупку
    if (await checkPurchase('rainbow_mode')) {
        rainbowModeActive = true;
        document.getElementById('rainbowMode').classList.add('rainbow-active');
        alert('🌈 Радужный режим активирован! Цвета будут плавно переливаться.');
    }
});

// Бот рисует
document.getElementById('botDraw').addEventListener('click', async () => {
    if (await checkPurchase('bot_drawing')) {
        showBotDrawingMenu();
    }
});

// Проверка покупки
async function checkPurchase(itemType) {
    if (itemType === 'rainbow_mode' && userStars >= 10) {
        return await processPayment(10, 'rainbow_mode');
    } else if (itemType === 'bot_drawing' && userStars >= 50) {
        return await processPayment(50, 'bot_drawing');
    } else {
        const cost = itemType === 'rainbow_mode' ? 10 : 50;
        alert(`❌ Недостаточно Stars!\nНужно: ${cost} ⭐\nВаш баланс: ${userStars} ⭐`);
        return false;
    }
}

// Обновление баланса
function updateBalance(stars) {
    userStars = stars;
    document.getElementById('starsBalance').textContent = `${stars} ⭐`;
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', async () => {
    // Загружаем данные пользователя
    if (userId) {
        const userData = await fetchUserData(userId);
        updateBalance(userData.stars);
        rainbowModeActive = userData.hasRainbowMode;
        botDrawingsAvailable = userData.botDrawings;
        
        if (rainbowModeActive) {
            document.getElementById('rainbowMode').classList.add('rainbow-active');
        }
    }
    
    // Инициализация холста
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
});