const AUTH = {
    admin: {
        id: 'admin1',
        name: 'Администратор',
        username: 'admin',
        password: 'admin123',
        role: 'admin'
    },
    
    initUsers: function() {
        if (!localStorage.getItem('users')) {
            const defaultUsers = [
                this.admin,
                {
                    id: 'courier1',
                    name: 'Иван Петров',
                    username: 'courier1',
                    password: 'courier123',
                    phone: '+7 (999) 123-45-67',
                    email: 'ivan@example.com',
                    role: 'courier',
                    status: 'online',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'courier2',
                    name: 'Анна Сидорова',
                    username: 'courier2',
                    password: 'courier123',
                    phone: '+7 (999) 765-43-21',
                    email: 'anna@example.com',
                    role: 'courier',
                    status: 'offline',
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('users', JSON.stringify(defaultUsers));
        }
    },
    
    getUsers: function() {
        return JSON.parse(localStorage.getItem('users')) || [];
    },
    
    saveUsers: function(users) {
        localStorage.setItem('users', JSON.stringify(users));
    },
    
    login: function(username, password, role) {
        const users = this.getUsers();
        const user = users.find(u => u.username === username && u.password === password && u.role === role);
        
        if (user) {
            const session = {
                userId: user.id,
                username: user.username,
                name: user.name,
                role: user.role,
                loginTime: new Date().toISOString()
            };
            localStorage.setItem('currentUser', JSON.stringify(session));
            
            if (user.role === 'courier') {
                this.updateCourierStatus(user.id, 'online');
            }
            
            return { success: true, user: session };
        }
        
        return { success: false, message: 'Неверный логин или пароль' };
    },
    
    logout: function() {
        const currentUser = this.getCurrentUser();
        if (currentUser && currentUser.role === 'courier') {
            this.updateCourierStatus(currentUser.userId, 'offline');
        }
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    },
    
    getCurrentUser: function() {
        const user = localStorage.getItem('currentUser');
        return user ? JSON.parse(user) : null;
    },
    
    checkAuth: function(requiredRole) {
        const user = this.getCurrentUser();
        
        if (!user) {
            window.location.href = 'login.html';
            return false;
        }
        
        if (requiredRole && user.role !== requiredRole) {
            window.location.href = 'login.html';
            return false;
        }
        
        return true;
    },
    
    addCourier: function(courierData) {
        const users = this.getUsers();
        const newCourier = {
            id: 'courier_' + Date.now(),
            ...courierData,
            role: 'courier',
            status: 'offline',
            createdAt: new Date().toISOString()
        };
        
        users.push(newCourier);
        this.saveUsers(users);
        return newCourier;
    },
    
    updateCourier: function(courierId, updates) {
        const users = this.getUsers();
        const index = users.findIndex(u => u.id === courierId);
        
        if (index !== -1) {
            users[index] = { ...users[index], ...updates };
            this.saveUsers(users);
            return users[index];
        }
        
        return null;
    },
    
    deleteCourier: function(courierId) {
        if (courierId === 'admin1') {
            return { success: false, message: 'Нельзя удалить администратора' };
        }
        
        const users = this.getUsers();
        const filtered = users.filter(u => u.id !== courierId);
        this.saveUsers(filtered);
        return { success: true };
    },
    
    getCouriers: function() {
        const users = this.getUsers();
        return users.filter(u => u.role === 'courier');
    },
    
    updateCourierStatus: function(courierId, status) {
        const users = this.getUsers();
        const courier = users.find(u => u.id === courierId);
        
        if (courier) {
            courier.status = status;
            this.saveUsers(users);
        }
    },
    
    getCourierStats: function(courierId) {
        const orders = DB.getOrders();
        const courierOrders = orders.filter(o => o.courierId === courierId);
        
        return {
            totalOrders: courierOrders.length,
            completedOrders: courierOrders.filter(o => o.status === 'delivered').length,
            totalEarnings: courierOrders.reduce((sum, order) => sum + (order.total || 0), 0),
            averageOrderTime: this.calculateAverageTime(courierOrders)
        };
    },
    
    calculateAverageTime: function(orders) {
        const completedOrders = orders.filter(o => o.completedAt && o.acceptedAt);
        
        if (completedOrders.length === 0) return 0;
        
        const totalTime = completedOrders.reduce((sum, order) => {
            const accepted = new Date(order.acceptedAt);
            const completed = new Date(order.completedAt);
            return sum + (completed - accepted);
        }, 0);
        
        return Math.round(totalTime / completedOrders.length / 60000);
    }
};

function handleLogin(event) {
    event.preventDefault();
    
    const role = document.getElementById('userRole').value;
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    const result = AUTH.login(username, password, role);
    
    if (result.success) {
        if (role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'courier.html';
        }
    } else {
        alert(result.message);
    }
}

function logout() {
    AUTH.logout();
}

document.addEventListener('DOMContentLoaded', function() {
    const path = window.location.pathname;
    const page = path.split('/').pop();
    
    const urlParams = new URLSearchParams(window.location.search);
    const roleParam = urlParams.get('role');
    
    if (roleParam) {
        const roleSelect = document.getElementById('userRole');
        if (roleSelect) {
            roleSelect.value = roleParam;
        }
    }
    
    if (page === 'admin.html') {
        if (!AUTH.checkAuth('admin')) return;
        const user = AUTH.getCurrentUser();
        const adminNameEl = document.getElementById('adminName');
        if (adminNameEl) adminNameEl.textContent = user.name;
    } else if (page === 'courier.html') {
        if (!AUTH.checkAuth('courier')) return;
        const user = AUTH.getCurrentUser();
        const courierNameEl = document.getElementById('courierName');
        if (courierNameEl) courierNameEl.textContent = user.name;
    }
});

AUTH.initUsers();