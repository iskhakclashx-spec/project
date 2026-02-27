let map = null;
let marker = null;
let cart = [];

document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    updateCartCount();
    loadCartFromStorage();
});

function loadCartFromStorage() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCartCount();
    }
}

function loadProducts(category = 'all') {
    const products = DB.getProducts();
    const menuGrid = document.getElementById('menuGrid');
    
    if (!menuGrid) return;
    
    let filteredProducts = products;
    if (category !== 'all') {
        filteredProducts = products.filter(p => p.category === category);
    }
    
    if (filteredProducts.length === 0) {
        menuGrid.innerHTML = '<p class="no-products">Товары не найдены</p>';
        return;
    }
    
    menuGrid.innerHTML = filteredProducts.map(product => `
        <div class="menu-item">
            <img src="${product.image}" alt="${product.name}" loading="lazy">
            <div class="menu-item-content">
                <h3>${product.name}</h3>
                <p>${product.description}</p>
                <div class="price">${product.price} ₽</div>
                <button class="add-to-cart-btn" onclick="addToCart(${product.id})">
                    Добавить в корзину
                </button>
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.menu-item img').forEach(img => {
        img.onerror = function() {
            this.src = 'https://via.placeholder.com/300x200?text=Food';
        };
    });
}

document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        loadProducts(this.dataset.category);
    });
});

function toggleCart() {
    const cartSection = document.getElementById('cart');
    cartSection.classList.toggle('active');
    updateCartDisplay();
    
    if (cartSection.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (!cartItems || !cartTotal) return;
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Корзина пуста</p>';
        cartTotal.textContent = '0 ₽';
        return;
    }
    
    const products = DB.getProducts();
    let total = 0;
    
    cartItems.innerHTML = cart.map(item => {
        const product = products.find(p => p.id === item.id);
        if (!product) return '';
        
        const itemTotal = product.price * item.quantity;
        total += itemTotal;
        
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <h4>${product.name}</h4>
                    <div class="cart-item-price">${product.price} ₽ × ${item.quantity}</div>
                </div>
                <div class="cart-item-actions">
                    <button onclick="updateCartItem(${item.id}, ${item.quantity - 1})">
                        <i class="fas fa-minus"></i>
                    </button>
                    <span>${item.quantity}</span>
                    <button onclick="updateCartItem(${item.id}, ${item.quantity + 1})">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button onclick="removeFromCart(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    cartTotal.textContent = `${total} ₽`;
}

function addToCart(productId) {
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: productId,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartCount();
    updateCartDisplay();
    showNotification('Товар добавлен в корзину');
}

function updateCartItem(productId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(productId);
        return;
    }
    
    const item = cart.find(i => i.id === productId);
    if (item) {
        item.quantity = newQuantity;
        saveCart();
        updateCartCount();
        updateCartDisplay();
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    updateCartDisplay();
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCount = document.querySelector('.cart-count');
    if (cartCount) {
        cartCount.textContent = count;
    }
}

function showCheckout() {
    if (cart.length === 0) {
        showNotification('Корзина пуста', 'error');
        return;
    }
    
    document.getElementById('checkout-modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeCheckout() {
    document.getElementById('checkout-modal').classList.remove('active');
    document.body.style.overflow = '';
    
    if (map) {
        map.remove();
        map = null;
    }
}

function getCurrentLocation() {
    if (navigator.geolocation) {
        showNotification('Определяем местоположение...', 'info');
        
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                showAddressOnMap();
                
                if (map) {
                    map.setView([lat, lng], 15);
                    
                    if (marker) {
                        marker.setLatLng([lat, lng]);
                    } else {
                        marker = L.marker([lat, lng]).addTo(map);
                    }
                }
                
                fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
                    .then(response => response.json())
                    .then(data => {
                        document.getElementById('address').value = data.display_name || 'Адрес найден';
                        showNotification('Местоположение определено!', 'success');
                    })
                    .catch(() => {
                        document.getElementById('address').value = `${lat}, ${lng}`;
                    });
            },
            function(error) {
                let message = 'Ошибка определения местоположения';
                switch(error.code) {
                    case error.PERMISSION_DENIED:
                        message = 'Доступ к геолокации запрещен';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = 'Информация о местоположении недоступна';
                        break;
                    case error.TIMEOUT:
                        message = 'Время ожидания истекло';
                        break;
                }
                showNotification(message, 'error');
            }
        );
    } else {
        showNotification('Геолокация не поддерживается вашим браузером', 'error');
    }
}

function showAddressOnMap() {
    const mapContainer = document.getElementById('map');
    mapContainer.style.display = 'block';
    
    if (!map) {
        map = L.map('map').setView([55.751244, 37.618423], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        
        map.on('click', function(e) {
            if (marker) {
                marker.setLatLng(e.latlng);
            } else {
                marker = L.marker(e.latlng).addTo(map);
            }
            
            fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${e.latlng.lat}&lon=${e.latlng.lng}`)
                .then(response => response.json())
                .then(data => {
                    document.getElementById('address').value = data.display_name || 'Адрес на карте';
                })
                .catch(() => {
                    document.getElementById('address').value = `${e.latlng.lat}, ${e.latlng.lng}`;
                });
        });
    }
}

function placeOrder(event) {
    event.preventDefault();
    
    const order = {
        id: Date.now(),
        customerName: document.getElementById('customerName').value,
        customerPhone: document.getElementById('customerPhone').value,
        address: document.getElementById('address').value,
        payment: 'cash',
        comment: document.getElementById('orderComment').value,
        items: [...cart],
        status: 'pending',
        createdAt: new Date().toISOString(),
        total: calculateTotal()
    };
    
    const orders = DB.getOrders();
    orders.push(order);
    DB.saveOrders(orders);
    
    cart = [];
    saveCart();
    updateCartCount();
    
    closeCheckout();
    showNotification('Заказ оформлен! Ожидайте курьера.');
    
    notifyCouriers(order);
}

function calculateTotal() {
    const products = DB.getProducts();
    return cart.reduce((sum, item) => {
        const product = products.find(p => p.id === item.id);
        return sum + (product ? product.price * item.quantity : 0);
    }, 0);
}

function notifyCouriers(order) {
    const notifications = JSON.parse(localStorage.getItem('courierNotifications') || '[]');
    notifications.push({
        id: Date.now(),
        orderId: order.id,
        message: `Новый заказ #${order.id} на сумму ${order.total} ₽`,
        read: false,
        createdAt: new Date().toISOString()
    });
    localStorage.setItem('courierNotifications', JSON.stringify(notifications));
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
        color: white;
        padding: 15px 25px;
        border-radius: 5px;
        z-index: 3000;
        animation: slideInRight 0.3s ease;
        max-width: 90%;
        word-wrap: break-word;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

function toggleMobileMenu() {
    const menu = document.getElementById('mobileMenu');
    menu.classList.toggle('active');
    
    if (menu.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

function closeMobileMenu() {
    document.getElementById('mobileMenu').classList.remove('active');
    document.body.style.overflow = '';
}

document.addEventListener('click', function(event) {
    const menu = document.getElementById('mobileMenu');
    const menuBtn = document.querySelector('.mobile-menu-btn');
    
    if (menu.classList.contains('active') && 
        !menu.contains(event.target) && 
        !menuBtn.contains(event.target)) {
        closeMobileMenu();
    }
});