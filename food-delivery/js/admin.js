let currentSection = 'products';

document.addEventListener('DOMContentLoaded', () => {
    loadProductsTable();
    loadOrders();
    loadCouriers();
    loadStatistics();
    
    setInterval(checkNewOrders, 5000);
});

function showSection(section) {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.admin-menu-item').forEach(i => i.classList.remove('active'));
    
    document.getElementById(`${section}-section`).classList.add('active');
    document.querySelector(`[onclick="showSection('${section}')"]`).classList.add('active');
    
    currentSection = section;
    
    if (section === 'orders') {
        loadOrders();
    } else if (section === 'couriers') {
        loadCouriers();
    } else if (section === 'statistics') {
        loadStatistics();
    }
}

function loadProductsTable() {
    const products = DB.getProducts();
    const tbody = document.getElementById('productsTableBody');
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td><img src="${product.image}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/50'"></td>
            <td>${product.name}</td>
            <td>${getCategoryName(product.category)}</td>
            <td>${product.price} ₽</td>
            <td>
                <button class="edit-btn" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-btn" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function getCategoryName(category) {
    const categories = {
        pizza: 'Пицца',
        burger: 'Бургеры',
        drinks: 'Напитки',
        desserts: 'Десерты'
    };
    return categories[category] || category;
}

function showAddProductModal() {
    document.getElementById('productModal').classList.add('active');
    document.getElementById('productForm').reset();
    document.getElementById('productForm').dataset.mode = 'add';
}

function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
}

function saveProduct(event) {
    event.preventDefault();
    
    const products = DB.getProducts();
    const newProduct = {
        id: Date.now(),
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        price: parseInt(document.getElementById('productPrice').value),
        description: document.getElementById('productDescription').value,
        image: document.getElementById('productImage').value || 'https://via.placeholder.com/300x200?text=Food'
    };
    
    products.push(newProduct);
    DB.saveProducts(products);
    
    closeProductModal();
    loadProductsTable();
    showNotification('Товар добавлен');
}

function editProduct(id) {
    const products = DB.getProducts();
    const product = products.find(p => p.id === id);
    
    if (product) {
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productImage').value = product.image;
        
        document.getElementById('productModal').classList.add('active');
        document.getElementById('productForm').dataset.mode = 'edit';
        document.getElementById('productForm').dataset.id = id;
    }
}

function deleteProduct(id) {
    if (confirm('Вы уверены, что хотите удалить этот товар?')) {
        const products = DB.getProducts();
        const filtered = products.filter(p => p.id !== id);
        DB.saveProducts(filtered);
        loadProductsTable();
        showNotification('Товар удален');
    }
}

function loadOrders() {
    const orders = DB.getOrders();
    const ordersGrid = document.getElementById('ordersGrid');
    const couriers = AUTH.getCouriers();
    
    if (orders.length === 0) {
        ordersGrid.innerHTML = '<p style="text-align: center; color: #999;">Нет заказов</p>';
        return;
    }
    
    ordersGrid.innerHTML = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(order => {
            const courier = order.courierId ? couriers.find(c => c.id === order.courierId) : null;
            
            return `
                <div class="order-card ${order.status === 'pending' ? 'new-order' : ''}">
                    <div class="order-header">
                        <h4>Заказ #${order.id}</h4>
                        <span class="order-status status-${order.status}">
                            ${getStatusText(order.status)}
                        </span>
                    </div>
                    <p><strong>Клиент:</strong> ${order.customerName}</p>
                    <p><strong>Телефон:</strong> ${order.customerPhone}</p>
                    <p><strong>Адрес:</strong> ${order.address}</p>
                    <p><strong>Сумма:</strong> ${order.total} ₽</p>
                    <p><strong>Оплата:</strong> Наличными</p>
                    ${courier ? `<p><strong>Курьер:</strong> ${courier.name}</p>` : ''}
                    <div class="order-actions">
                        <select class="courier-select" onchange="assignCourier(${order.id}, this.value)">
                            <option value="">Назначить курьера</option>
                            ${couriers.filter(c => c.status === 'online').map(c => `
                                <option value="${c.id}" ${order.courierId === c.id ? 'selected' : ''}>
                                    ${c.name} (${c.status})
                                </option>
                            `).join('')}
                        </select>
                        <button class="accept-order-btn" onclick="updateOrderStatus(${order.id}, 'accepted')">
                            Принять
                        </button>
                        <button class="complete-order-btn" onclick="updateOrderStatus(${order.id}, 'delivered')">
                            Доставлен
                        </button>
                        <button class="delete-btn" onclick="deleteOrder(${order.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
}

function getStatusText(status) {
    const statuses = {
        pending: 'Ожидает',
        accepted: 'Принят',
        delivered: 'Доставлен'
    };
    return statuses[status] || status;
}

function updateOrderStatus(orderId, newStatus) {
    const orders = DB.getOrders();
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        order.status = newStatus;
        if (newStatus === 'delivered') {
            order.completedAt = new Date().toISOString();
        }
        DB.saveOrders(orders);
        loadOrders();
        showNotification('Статус заказа обновлен');
    }
}

function assignCourier(orderId, courierId) {
    const orders = DB.getOrders();
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        order.courierId = courierId || null;
        DB.saveOrders(orders);
        loadOrders();
        showNotification(courierId ? 'Курьер назначен' : 'Курьер откреплен');
    }
}

function deleteOrder(orderId) {
    if (confirm('Удалить заказ?')) {
        const orders = DB.getOrders();
        const filtered = orders.filter(o => o.id !== orderId);
        DB.saveOrders(filtered);
        loadOrders();
        loadStatistics();
        showNotification('Заказ удален');
    }
}

function loadCouriers() {
    const couriers = AUTH.getCouriers();
    const tbody = document.getElementById('couriersTableBody');
    const statsContainer = document.getElementById('courierStats');
    
    tbody.innerHTML = couriers.map(courier => {
        const stats = AUTH.getCourierStats(courier.id);
        return `
            <tr>
                <td>${courier.id}</td>
                <td>${courier.name}</td>
                <td>${courier.username}</td>
                <td>${courier.phone || 'Не указан'}</td>
                <td>
                    <span class="status-indicator ${courier.status}"></span>
                    ${courier.status === 'online' ? 'Онлайн' : 'Офлайн'}
                </td>
                <td>${stats.totalOrders}</td>
                <td>
                    <button class="edit-btn" onclick="editCourier('${courier.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-btn" onclick="deleteCourier('${courier.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    const totalCouriers = couriers.length;
    const onlineCouriers = couriers.filter(c => c.status === 'online').length;
    const totalDeliveries = couriers.reduce((sum, c) => sum + AUTH.getCourierStats(c.id).totalOrders, 0);
    
    statsContainer.innerHTML = `
        <div class="stats-cards">
            <div class="stat-card">
                <i class="fas fa-bicycle"></i>
                <div class="stat-info">
                    <h3>Всего курьеров</h3>
                    <p>${totalCouriers}</p>
                </div>
            </div>
            <div class="stat-card">
                <i class="fas fa-check-circle"></i>
                <div class="stat-info">
                    <h3>Онлайн</h3>
                    <p>${onlineCouriers}</p>
                </div>
            </div>
            <div class="stat-card">
                <i class="fas fa-truck"></i>
                <div class="stat-info">
                    <h3>Всего доставок</h3>
                    <p>${totalDeliveries}</p>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('totalCouriers').textContent = totalCouriers;
}

function showAddCourierModal() {
    document.getElementById('courierModal').classList.add('active');
    document.getElementById('courierForm').reset();
}

function closeCourierModal() {
    document.getElementById('courierModal').classList.remove('active');
}

function saveCourier(event) {
    event.preventDefault();
    
    const courierData = {
        name: document.getElementById('courierName').value,
        username: document.getElementById('courierUsername').value,
        password: document.getElementById('courierPassword').value,
        phone: document.getElementById('courierPhone').value,
        email: document.getElementById('courierEmail').value
    };
    
    AUTH.addCourier(courierData);
    closeCourierModal();
    loadCouriers();
    showNotification('Курьер добавлен');
}

function editCourier(courierId) {
    const couriers = AUTH.getCouriers();
    const courier = couriers.find(c => c.id === courierId);
    
    if (courier) {
        document.getElementById('courierName').value = courier.name;
        document.getElementById('courierUsername').value = courier.username;
        document.getElementById('courierPassword').value = courier.password;
        document.getElementById('courierPhone').value = courier.phone || '';
        document.getElementById('courierEmail').value = courier.email || '';
        
        document.getElementById('courierModal').classList.add('active');
        document.getElementById('courierForm').dataset.mode = 'edit';
        document.getElementById('courierForm').dataset.id = courierId;
    }
}

function deleteCourier(courierId) {
    if (confirm('Вы уверены, что хотите удалить этого курьера?')) {
        const result = AUTH.deleteCourier(courierId);
        if (result.success) {
            loadCouriers();
            showNotification('Курьер удален');
        } else {
            alert(result.message);
        }
    }
}

function checkNewOrders() {
    const orders = DB.getOrders();
    const newOrders = orders.filter(o => o.status === 'pending');
    
    if (newOrders.length > 0 && currentSection !== 'orders') {
        document.querySelector('[onclick="showSection(\'orders\')"]').style.background = '#ff4757';
    }
}

function loadStatistics() {
    const orders = DB.getOrders();
    const couriers = AUTH.getCouriers();
    
    document.getElementById('totalOrders').textContent = orders.length;
    
    const revenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
    document.getElementById('totalRevenue').textContent = `${revenue} ₽`;
    
    const uniqueCustomers = new Set(orders.map(o => o.customerPhone)).size;
    document.getElementById('totalCustomers').textContent = uniqueCustomers;
    
    document.getElementById('totalCouriers').textContent = couriers.length;
    
    renderOrdersChart(orders);
}

function renderOrdersChart(orders) {
    const chartContainer = document.getElementById('ordersChart');
    
    const ordersByDay = {};
    orders.forEach(order => {
        const date = new Date(order.createdAt).toLocaleDateString();
        ordersByDay[date] = (ordersByDay[date] || 0) + 1;
    });
    
    const dates = Object.keys(ordersByDay).slice(-7);
    const counts = dates.map(date => ordersByDay[date]);
    
    chartContainer.innerHTML = `
        <div style="display: flex; gap: 10px; align-items: flex-end; height: 200px; padding: 20px; background: #f8f9fa; border-radius: 10px;">
            ${dates.map((date, i) => `
                <div style="flex: 1; text-align: center;">
                    <div style="height: ${counts[i] * 20}px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 5px 5px 0 0;"></div>
                    <div style="margin-top: 5px; font-size: 0.8rem;">${date}</div>
                    <div style="font-weight: bold;">${counts[i]}</div>
                </div>
            `).join('')}
        </div>
    `;
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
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