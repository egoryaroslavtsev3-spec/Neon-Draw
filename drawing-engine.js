// Движок для рисования неоновых эффектов

class NeonDrawingEngine {
    constructor(ctx) {
        this.ctx = ctx;
        this.glowLayers = [];
    }
    
    // Рисование неоновой линии
    drawNeonLine(x1, y1, x2, y2, color, width) {
        // Многослойный эффект свечения
        const layers = [
            { width: width * 3, opacity: 0.1, blur: 20 },
            { width: width * 2, opacity: 0.3, blur: 15 },
            { width: width, opacity: 0.7, blur: 10 },
            { width: width * 0.5, opacity: 1, blur: 5 }
        ];
        
        layers.forEach(layer => {
            this.ctx.beginPath();
            this.ctx.moveTo(x1, y1);
            this.ctx.lineTo(x2, y2);
            this.ctx.strokeStyle = this.adjustOpacity(color, layer.opacity);
            this.ctx.lineWidth = layer.width;
            this.ctx.shadowBlur = layer.blur;
            this.ctx.shadowColor = color;
            this.ctx.stroke();
        });
        
        // Сбрасываем тень
        this.ctx.shadowBlur = 0;
    }
    
    // Генерация рисунка ботом
    async generateBotDrawing(style = 'abstract') {
        const width = this.ctx.canvas.width;
        const height = this.ctx.canvas.height;
        
        // Очищаем холст
        this.ctx.fillStyle = '#111';
        this.ctx.fillRect(0, 0, width, height);
        
        // Генерируем неоновый рисунок в зависимости от стиля
        switch(style) {
            case 'abstract':
                this.generateAbstractNeon();
                break;
            case 'geometric':
                this.generateGeometricNeon();
                break;
            case 'cosmic':
                this.generateCosmicNeon();
                break;
            case 'circuit':
                this.generateCircuitNeon();
                break;
            case 'wave':
                this.generateWaveNeon();
                break;
        }
        
        return this.ctx.canvas.toDataURL();
    }
    
    generateAbstractNeon() {
        const colors = ['#ff00ff', '#00ffff', '#ffff00', '#ff0000', '#00ff00'];
        
        for (let i = 0; i < 50; i++) {
            const x1 = Math.random() * this.ctx.canvas.width;
            const y1 = Math.random() * this.ctx.canvas.height;
            const x2 = x1 + Math.random() * 100 - 50;
            const y2 = y1 + Math.random() * 100 - 50;
            const color = colors[Math.floor(Math.random() * colors.length)];
            
            this.drawNeonLine(x1, y1, x2, y2, color, 3 + Math.random() * 5);
        }
    }
    
    generateGeometricNeon() {
        // Генерация геометрических фигур
        const colors = ['#ff00ff', '#00ffff', '#ffff00'];
        
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * this.ctx.canvas.width;
            const y = Math.random() * this.ctx.canvas.height;
            const size = 20 + Math.random() * 50;
            const sides = 3 + Math.floor(Math.random() * 5);
            const color = colors[i % colors.length];
            
            this.drawNeonPolygon(x, y, size, sides, color);
        }
    }
    
    drawNeonPolygon(x, y, radius, sides, color) {
        this.ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const angle = (i * 2 * Math.PI) / sides;
            const px = x + radius * Math.cos(angle);
            const py = y + radius * Math.sin(angle);
            
            if (i === 0) {
                this.ctx.moveTo(px, py);
            } else {
                this.ctx.lineTo(px, py);
            }
        }
        this.ctx.closePath();
        
        // Эффект свечения
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 3;
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = color;
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }
    
    // Вспомогательные функции
    adjustOpacity(color, opacity) {
        if (color.startsWith('#')) {
            const r = parseInt(color.slice(1, 3), 16);
            const g = parseInt(color.slice(3, 5), 16);
            const b = parseInt(color.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }
        return color;
    }
    
    // Радужный цвет
    getRainbowColor(hue) {
        return `hsl(${hue % 360}, 100%, 50%)`;
    }
}

// Экспорт движка
window.NeonDrawingEngine = NeonDrawingEngine;

// Функция для меню бота
function showBotDrawingMenu() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <h3>🤖 Выберите стиль рисунка</h3>
            <div class="styles-grid">
                <button class="style-btn" data-style="abstract">
                    🎨 Абстрактный
                </button>
                <button class="style-btn" data-style="geometric">
                    🔶 Геометрический
                </button>
                <button class="style-btn" data-style="cosmic">
                    🌌 Космический
                </button>
                <button class="style-btn" data-style="circuit">
                    🔌 Электрический
                </button>
                <button class="style-btn" data-style="wave">
                    🌊 Волновой
                </button>
            </div>
            <button class="close-btn">✖️ Закрыть</button>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Обработчики выбора стиля
    modal.querySelectorAll('.style-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const style = btn.dataset.style;
            const engine = new NeonDrawingEngine(ctx);
            const drawing = await engine.generateBotDrawing(style);
            
            // Показываем результат
            showDrawingResult(drawing, style);
            modal.remove();
        });
    });
    
    modal.querySelector('.close-btn').addEventListener('click', () => {
        modal.remove();
    });
}

function showDrawingResult(imageData, style) {
    const resultModal = document.createElement('div');
    resultModal.className = 'modal';
    resultModal.innerHTML = `
        <div class="modal-content">
            <h3>🎨 Ваш рисунок в стиле "${getStyleName(style)}"</h3>
            <img src="${imageData}" alt="Рисунок бота" style="width: 100%; border-radius: 10px;">
            <div class="result-actions">
                <button id="saveDrawing">💾 Сохранить</button>
                <button id="shareDrawing">📤 Поделиться</button>
                <button class="close-btn">✖️ Закрыть</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(resultModal);
    
    // Обработчики действий
    resultModal.querySelector('#saveDrawing').addEventListener('click', () => {
        saveDrawingToGallery(imageData, style);
        alert('✅ Рисунок сохранен в галерею!');
    });
    
    resultModal.querySelector('#shareDrawing').addEventListener('click', () => {
        shareDrawing(imageData);
    });
    
    resultModal.querySelector('.close-btn').addEventListener('click', () => {
        resultModal.remove();
    });
}

function getStyleName(style) {
    const names = {
        'abstract': 'Абстрактный',
        'geometric': 'Геометрический',
        'cosmic': 'Космический',
        'circuit': 'Электрический',
        'wave': 'Волновой'
    };
    return names[style] || style;
}