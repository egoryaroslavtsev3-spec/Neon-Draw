const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// База данных
const db = new sqlite3.Database('./database/database.db');

// Создание таблиц
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id INTEGER UNIQUE,
        username TEXT,
        stars INTEGER DEFAULT 0,
        rainbow_mode BOOLEAN DEFAULT 0,
        bot_drawings INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS drawings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        image_data TEXT,
        style TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`);
    
    db.run(`CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        amount INTEGER,
        item_type TEXT,
        telegram_payment_id TEXT UNIQUE,
        status TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
    )`);
});

// API Endpoints

// Получение данных пользователя
app.get('/api/user/:telegramId', (req, res) => {
    const { telegramId } = req.params;
    
    db.get(
        'SELECT * FROM users WHERE telegram_id = ?',
        [telegramId],
        (err, row) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            if (row) {
                res.json({
                    id: row.id,
                    stars: row.stars,
                    hasRainbowMode: Boolean(row.rainbow_mode),
                    botDrawings: row.bot_drawings
                });
            } else {
                // Создаем нового пользователя
                db.run(
                    'INSERT INTO users (telegram_id, username, stars) VALUES (?, ?, 100)',
                    [telegramId, req.query.username || 'User'],
                    function(err) {
                        if (err) {
                            res.status(500).json({ error: err.message });
                            return;
                        }
                        
                        res.json({
                            id: this.lastID,
                            stars: 100,
                            hasRainbowMode: false,
                            botDrawings: 0
                        });
                    }
                );
            }
        }
    );
});

// Обновление Stars
app.post('/api/user/:telegramId/stars', (req, res) => {
    const { telegramId } = req.params;
    const { amount } = req.body;
    
    db.run(
        'UPDATE users SET stars = stars + ? WHERE telegram_id = ?',
        [amount, telegramId],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({ success: true, affectedRows: this.changes });
        }
    );
});

// Активация радужного режима
app.post('/api/user/:telegramId/rainbow-mode', (req, res) => {
    const { telegramId } = req.params;
    
    db.run(
        'UPDATE users SET rainbow_mode = 1 WHERE telegram_id = ?',
        [telegramId],
        function(err) {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            // Списываем Stars
            db.run(
                'UPDATE users SET stars = stars - 10 WHERE telegram_id = ? AND stars >= 10',
                [telegramId]
            );
            
            res.json({ success: true });
        }
    );
});

// Добавление рисунка
app.post('/api/user/:telegramId/drawing', (req, res) => {
    const { telegramId } = req.params;
    const { imageData, style } = req.body;
    
    db.get(
        'SELECT id FROM users WHERE telegram_id = ?',
        [telegramId],
        (err, user) => {
            if (err || !user) {
                res.status(500).json({ error: 'User not found' });
                return;
            }
            
            db.run(
                'INSERT INTO drawings (user_id, image_data, style) VALUES (?, ?, ?)',
                [user.id, imageData, style],
                function(err) {
                    if (err) {
                        res.status(500).json({ error: err.message });
                        return;
                    }
                    
                    res.json({ success: true, drawingId: this.lastID });
                }
            );
        }
    );
});

// Получение рисунков пользователя
app.get('/api/user/:telegramId/drawings', (req, res) => {
    const { telegramId } = req.params;
    
    db.all(
        `SELECT d.* FROM drawings d 
         JOIN users u ON d.user_id = u.id 
         WHERE u.telegram_id = ? 
         ORDER BY d.created_at DESC`,
        [telegramId],
        (err, rows) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json(rows);
        }
    );
});

// Эндпоинт для вебхуков от Telegram Payments
app.post('/api/webhook/telegram-payment', (req, res) => {
    const payment = req.body;
    
    // Проверяем подпись (в реальном приложении)
    // const secretToken = process.env.TELEGRAM_PAYMENT_TOKEN;
    
    // Логируем платеж
    db.run(
        `INSERT INTO payments (user_id, amount, item_type, telegram_payment_id, status)
         VALUES (?, ?, ?, ?, ?)`,
        [
            payment.from.id,
            payment.total_amount / 100,
            payment.invoice_payload,
            payment.telegram_payment_charge_id,
            'completed'
        ]
    );
    
    // Обновляем баланс или активируем функцию
    if (payment.invoice_payload === 'rainbow_mode') {
        db.run(
            'UPDATE users SET rainbow_mode = 1 WHERE telegram_id = ?',
            [payment.from.id]
        );
    } else if (payment.invoice_payload === 'bot_drawing') {
        db.run(
            'UPDATE users SET bot_drawings = bot_drawings + 1 WHERE telegram_id = ?',
            [payment.from.id]
        );
    }
    
    res.json({ ok: true });
});

// Старт сервера
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📱 Web App URL: ${process.env.WEB_APP_URL}`);
});