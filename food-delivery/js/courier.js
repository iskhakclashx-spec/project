let currentCourier = null;
let courierStatus = 'online';

document.addEventListener('DOMContentLoaded', () => {
    const user = AUTH.getCurrentUser();
    if (!user) return;
    
    const users = AUTH.getUsers();
    currentCourier = users.find(u => u.id === user.userId);
    
    if (currentCourier) {
        document.getElementById('courierName').textContent = currentCourier.name;
        courierStatus = currentCourier.status || 'online';
        updateCourierStatusDisplay();
        loadCourierProfile();
        loadAvailableOrders();
        loadMyOrders();
        loadOrderHistory();
        loadNotifications();
        
        setInterval(checkNewOrders, 3000);
    }
});

function loadCourierProfile() {
    const stats = AUTH.getCourierStats(currentCourier.id);
    const profileDiv = document.getElementById('courierProfile');
    
    profileDiv.innerHTML = `
        <p><i class="fas fa-user"></i> ${currentCourier.name}</p>
        <p><i class="fas fa-phone"></i> ${currentCourier.phone || 'Не указан'}</p>
        <p><i class="fas fa-envelope"></i> ${currentCourier.email || 'Не указан'}</p>
        <p><i class="fas fa-chart-line"></i> Выполнено заказов: ${stats.completedOrders}</p>
        <p><i class="fas fa-clock"></i> Среднее время: ${stats.averageOrderTime} мин</p>
        <p><i class="fas fa-dollar-sign"></i> Заработано: ${stats.totalEarnings} ₽</p>
    `;
}

function toggleCourierStatus() {
    courierStatus = courierStatus === 'online' ? 'offline' : 'online';
    AUTH.updateCourierStatus(currentCourier.id, courierStatus);
    updateCourierStatusDisplay();
    
    if (courierStatus === 'online') {
        loadAvailableOrders();
        showNotification('Вы онлайн');
    } else {
        showNotification('Вы офлайн');
    }
}

function updateCourierStatusDisplay() {
    const statusIndicator = document.querySelector('.status-indicator');
    const statusText = document.querySelector('.courier-status span:last-child');
    
    statusIndicator.className = `status-indicator ${courierStatus}`;
    statusText.textContent = courierStatus === 'online' ? 'Онлайн' : 'Офлайн';
}

function loadAvailableOrders() {
    if (courierStatus === 'offline') {
        document.getElementById('availableOrders').innerHTML = 
            '<p style="text-align: center; color: #999;">Вы офлайн. Включите онлайн статус для получения заказов</p>';
        return;
    }
    
    const orders = DB.getOrders();
    const availableOrders = orders.filter(o => o.status === 'pending' && !o.courierId);
    
    const container = document.getElementById('availableOrders');
    
    if (availableOrders.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">Нет доступных заказов</p>';
        return;
    }
    
    container.innerHTML = availableOrders.map(order => `
        <div class="order-card new-order" onclick="showOrderDetails(${order.id})">
            <div class="order-header">
                <h4>Заказ #${order.id}</h4>
                <span class="order-status status-pending">Новый</span>
            </div>
            <p><strong>Адрес:</strong> ${order.address}</p>
            <p><strong>Сумма:</strong> ${order.total} ₽</p>
            <p><strong>Оплата:</strong> Наличными</p>
            <button class="accept-order-btn" onclick="acceptOrder(${order.id}); event.stopPropagation();">
                Принять заказ
            </button>
        </div>
    `).join('');
}

function loadMyOrders() {
    const orders = DB.getOrders();
    const myOrders = orders.filter(o => o.courierId === currentCourier.id && o.status !== 'delivered');
    
    const container = document.getElementById('myOrders');
    
    if (myOrders.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">Нет активных заказов</p>';
        return;
    }
    
    container.innerHTML = myOrders.map(order => `
        <div class="order-card" onclick="showOrderDetails(${order.id})">
            <div class="order-header">
                <h4>Заказ #${order.id}</h4>
                <span class="order-status status-${order.status}">
                    ${order.status === 'accepted' ? 'В пути' : 'Доставлен'}
                </span>
            </div>
            <p><strong>Адрес:</strong> ${order.address}</p>
            <p><strong>Клиент:</strong> ${order.customerName}</p>
            <p><strong>Телефон:</strong> ${order.customerPhone}</p>
            <p><strong>Сумма:</strong> ${order.total} ₽</p>
            ${order.status === 'accepted' ? `
                <button class="complete-order-btn" onclick="completeOrder(${order.id}); event.stopPropagation();">
                    Завершить доставку
                </button>
            ` : ''}
        </div>
    `).join('');
}

function loadOrderHistory() {
    const orders = DB.getOrders();
    const history = orders.filter(o => o.courierId === currentCourier.id && o.status === 'delivered')
        .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
        .slice(0, 10);
    
    const container = document.getElementById('orderHistory');
    
    if (history.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">История пуста</p>';
        return;
    }
    
    container.innerHTML = history.map(order => `
        <div class="order-card" onclick="showOrderDetails(${order.id})">
            <div class="order-header">
                <h4>Заказ #${order.id}</h4>
                <span class="order-status status-delivered">Доставлен</span>
            </div>
            <p><strong>Адрес:</strong> ${order.address}</p>
            <p><strong>Дата:</strong> ${new Date(order.completedAt).toLocaleString()}</p>
            <p><strong>Сумма:</strong> ${order.total} ₽</p>
        </div>
    `).join('');
}

function acceptOrder(orderId) {
    if (courierStatus === 'offline') {
        showNotification('Включите онлайн статус для принятия заказов', 'error');
        return;
    }
    
    const orders = DB.getOrders();
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        order.status = 'accepted';
        order.courierId = currentCourier.id;
        order.acceptedAt = new Date().toISOString();
        DB.saveOrders(orders);
        
        loadAvailableOrders();
        loadMyOrders();
        addNotification(`Заказ #${orderId} принят`);
        showNotification('Заказ принят!');
        loadCourierProfile();
    }
}

function completeOrder(orderId) {
    const orders = DB.getOrders();
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        order.status = 'delivered';
        order.completedAt = new Date().toISOString();
        DB.saveOrders(orders);
        
        loadMyOrders();
        loadOrderHistory();
        addNotification(`Заказ #${orderId} доставлен`);
        showNotification('Заказ доставлен!');
        loadCourierProfile();
    }
}

function checkNewOrders() {
    if (courierStatus === 'offline') return;
    
    const orders = DB.getOrders();
    const notifications = JSON.parse(localStorage.getItem('courierNotifications') || '[]');
    const newOrders = orders.filter(o => o.status === 'pending' && !o.courierId);
    
    newOrders.forEach(order => {
        const existingNotification = notifications.find(n => n.orderId === order.id);
        if (!existingNotification) {
            const notification = {
                id: Date.now() + order.id,
                orderId: order.id,
                message: `Новый заказ #${order.id} на сумму ${order.total} ₽`,
                courierId: currentCourier.id,
                read: false,
                createdAt: new Date().toISOString()
            };
            notifications.push(notification);
            showOrderNotification(notification);
            playNotificationSound();
        }
    });
    
    localStorage.setItem('courierNotifications', JSON.stringify(notifications));
    loadNotifications();
}

function loadNotifications() {
    const notifications = JSON.parse(localStorage.getItem('courierNotifications') || '[]');
    const courierNotifications = notifications.filter(n => n.courierId === currentCourier.id);
    
    const container = document.getElementById('notificationsList');
    
    if (courierNotifications.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">Нет уведомлений</p>';
        return;
    }
    
    container.innerHTML = courierNotifications
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10)
        .map(notification => `
            <div class="notification ${notification.read ? '' : 'new'}" onclick="markNotificationRead(${notification.id})">
                <p>${notification.message}</p>
                <small>${new Date(notification.createdAt).toLocaleTimeString()}</small>
            </div>
        `).join('');
}

function addNotification(message) {
    const notifications = JSON.parse(localStorage.getItem('courierNotifications') || '[]');
    notifications.push({
        id: Date.now(),
        message: message,
        courierId: currentCourier.id,
        read: true,
        createdAt: new Date().toISOString()
    });
    localStorage.setItem('courierNotifications', JSON.stringify(notifications));
    loadNotifications();
}

function showOrderNotification(notification) {
    const notificationElement = document.createElement('div');
    notificationElement.className = 'notification new';
    notificationElement.innerHTML = `
        <p>${notification.message}</p>
        <button onclick="acceptOrder(${notification.orderId})">Принять</button>
        <button onclick="this.parentElement.remove()">Закрыть</button>
    `;
    notificationElement.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 4000;
        animation: slideInRight 0.3s ease;
    `;
    
    notificationElement.querySelectorAll('button').forEach(btn => {
        btn.style.cssText = `
            margin: 5px;
            padding: 8px 15px;
            border: none;
            border-radius: 5px;
            cursor: pointer;
            background: white;
            color: #667eea;
            font-weight: bold;
        `;
    });
    
    document.body.appendChild(notificationElement);
    
    setTimeout(() => {
        notificationElement.remove();
    }, 10000);
}

function markNotificationRead(id) {
    const notifications = JSON.parse(localStorage.getItem('courierNotifications') || '[]');
    const notification = notifications.find(n => n.id === id);
    if (notification) {
        notification.read = true;
        localStorage.setItem('courierNotifications', JSON.stringify(notifications));
        loadNotifications();
    }
}

function showOrderDetails(orderId) {
    const orders = DB.getOrders();
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        const products = DB.getProducts();
        const content = document.getElementById('orderDetailsContent');
        
        content.innerHTML = `
            <div style="padding: 20px;">
                <h4>Заказ #${order.id}</h4>
                <p><strong>Клиент:</strong> ${order.customerName}</p>
                <p><strong>Телефон:</strong> ${order.customerPhone}</p>
                <p><strong>Адрес:</strong> ${order.address}</p>
                <p><strong>Комментарий:</strong> ${order.comment || 'Нет'}</p>
                
                <h5 style="margin-top: 20px;">Состав заказа:</h5>
                <ul style="list-style: none; padding: 0;">
                    ${order.items.map(item => {
                        const product = products.find(p => p.id === item.id);
                        return `
                            <li style="margin: 10px 0;">
                                ${product.name} × ${item.quantity} = ${product.price * item.quantity} ₽
                            </li>
                        `;
                    }).join('')}
                </ul>
                
                <p style="font-size: 1.2rem; font-weight: bold; margin-top: 20px;">
                    Итого: ${order.total} ₽
                </p>
                <p><strong>Оплата:</strong> Наличными</p>
                
                ${order.status === 'pending' && !order.courierId ? `
                    <button class="accept-order-btn" onclick="acceptOrder(${order.id}); closeOrderDetails();">
                        Принять заказ
                    </button>
                ` : ''}
                
                ${order.status === 'accepted' && order.courierId === currentCourier.id ? `
                    <button class="complete-order-btn" onclick="completeOrder(${order.id}); closeOrderDetails();">
                        Завершить доставку
                    </button>
                ` : ''}
            </div>
        `;
        
        document.getElementById('orderDetailsModal').classList.add('active');
    }
}

function closeOrderDetails() {
    document.getElementById('orderDetailsModal').classList.remove('active');
}

function playNotificationSound() {
    const audio = new Audio('https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3');
    audio.play().catch(e => console.log('Audio playback failed:', e));
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : '#f44336'};
        color: white;
        padding: 15px 25px;
        border-radius: 5px;
        z-index: 3000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}