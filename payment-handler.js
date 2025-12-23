// Обработчик платежей через Telegram Stars

class PaymentHandler {
    constructor(botToken) {
        this.botToken = botToken;
        this.apiUrl = 'https://api.telegram.org/bot' + botToken;
    }
    
    // Инициализация платежа
    async initPayment(userId, amount, description, payload) {
        try {
            // В реальном приложении здесь был бы вызов к вашему серверу
            // для создания платежа через Telegram Payments API
            
            const response = await fetch(`${this.apiUrl}/sendInvoice`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    chat_id: userId,
                    title: 'Покупка в Neon Draw',
                    description: description,
                    payload: payload,
                    provider_token: 'YOUR_PROVIDER_TOKEN', // Замените на ваш
                    currency: 'XTR', // Telegram Stars
                    prices: [
                        {
                            label: description,
                            amount: amount * 100 // В центах
                        }
                    ],
                    start_parameter: payload
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Payment error:', error);
            return null;
        }
    }
    
    // Проверка платежа
    async verifyPayment(paymentId) {
        // Проверка статуса платежа
        // В реальном приложении - вебхук от Telegram
        return true;
    }
    
    // Обработка успешного платежа
    async processSuccessfulPayment(userId, paymentData) {
        // Обновление баланса пользователя
        const starsEarned = paymentData.total_amount / 100;
        
        // Сохраняем в базу данных
        await this.updateUserStars(userId, starsEarned);
        
        // Если это покупка функции, активируем её
        if (paymentData.invoice_payload === 'rainbow_mode') {
            await this.activateRainbowMode(userId);
        } else if (paymentData.invoice_payload === 'bot_drawing') {
            await this.addBotDrawing(userId);
        }
        
        return { success: true, stars: starsEarned };
    }
    
    // Обновление Stars пользователя
    async updateUserStars(userId, stars) {
        // Здесь должен быть запрос к вашему серверу
        console.log(`Updating stars for user ${userId}: +${stars}`);
        
        // Временная реализация
        localStorage.setItem(`user_${userId}_stars`, 
            (parseInt(localStorage.getItem(`user_${userId}_stars`) || '0') + stars).toString());
    }
    
    // Активация радужного режима
    async activateRainbowMode(userId) {
        localStorage.setItem(`user_${userId}_rainbow`, 'true');
    }
    
    // Добавление рисунка от бота
    async addBotDrawing(userId) {
        const current = parseInt(localStorage.getItem(`user_${userId}_bot_drawings`) || '0');
        localStorage.setItem(`user_${userId}_bot_drawings`, (current + 1).toString());
    }
}

// Экспорт обработчика
window.PaymentHandler = PaymentHandler;

// Глобальные функции для работы с платежами
async function processPayment(amount, itemType) {
    const tg = window.Telegram.WebApp;
    const userId = tg.initDataUnsafe?.user?.id;
    
    if (!userId) {
        alert('❌ Необходимо авторизоваться в Telegram');
        return false;
    }
    
    try {
        // Показываем инвойс
        tg.showInvoice({
            title: getItemTitle(itemType),
            description: getItemDescription(itemType),
            payload: itemType,
            currency: 'XTR',
            prices: [{
                label: getItemTitle(itemType),
                amount: amount * 100
            }]
        });
        
        // Обработка успешного платежа (через событие)
        tg.onEvent('invoiceClosed', (event) => {
            if (event.status === 'paid') {
                handleSuccessfulPayment(userId, amount, itemType);
            }
        });
        
        return true;
    } catch (error) {
        console.error('Payment error:', error);
        alert('❌ Ошибка при оплате');
        return false;
    }
}

function getItemTitle(itemType) {
    const titles = {
        'rainbow_mode': '🌈 Радужный режим',
        'bot_drawing': '🤖 Рисунок от бота'
    };
    return titles[itemType] || 'Покупка';
}

function getItemDescription(itemType) {
    const descriptions = {
        'rainbow_mode': 'Активация радужного режима для рисования',
        'bot_drawing': 'Бот создаст уникальный неоновый рисунок'
    };
    return descriptions[itemType] || '';
}

async function handleSuccessfulPayment(userId, amount, itemType) {
    // Обновляем баланс на фронтенде
    const currentStars = parseInt(localStorage.getItem(`user_${userId}_stars`) || '0');
    localStorage.setItem(`user_${userId}_stars`, (currentStars - amount).toString());
    
    // Обновляем интерфейс
    updateBalance(currentStars - amount);
    
    // Активируем функцию
    if (itemType === 'rainbow_mode') {
        localStorage.setItem(`user_${userId}_rainbow`, 'true');
        alert('✅ Радужный режим активирован!');
        document.getElementById('rainbowMode').classList.add('rainbow-active');
    } else if (itemType === 'bot_drawing') {
        alert('✅ Куплен 1 рисунок от бота!');
    }
}

// Функция для добавления Stars (тестовая)
function addTestStars(amount) {
    const tg = window.Telegram.WebApp;
    const userId = tg.initDataUnsafe?.user?.id;
    
    if (userId) {
        const currentStars = parseInt(localStorage.getItem(`user_${userId}_stars`) || '0');
        localStorage.setItem(`user_${userId}_stars`, (currentStars + amount).toString());
        updateBalance(currentStars + amount);
        alert(`✅ Добавлено ${amount} ⭐`);
    }
}

// Обработчик кнопки "Добавить Stars"
document.getElementById('addStars')?.addEventListener('click', () => {
    // В реальном приложении здесь был бы вызов платежной системы
    // Для демо - добавляем тестовые звезды
    addTestStars(100);
});