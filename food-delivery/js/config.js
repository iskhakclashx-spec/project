const CONFIG = {
    apiUrl: 'http://localhost:3000/api',
    mapboxToken: 'YOUR_MAPBOX_TOKEN',
    googleMapsApiKey: 'YOUR_GOOGLE_MAPS_API_KEY'
};

const DB = {
    getProducts: () => {
        const products = localStorage.getItem('products');
        return products ? JSON.parse(products) : [
            {
                id: 1,
                name: 'Маргарита',
                category: 'pizza',
                price: 450,
                description: 'Томатный соус, моцарелла, базилик',
                image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
            },
            {
                id: 2,
                name: 'Пепперони',
                category: 'pizza',
                price: 550,
                description: 'Томатный соус, моцарелла, пепперони',
                image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
            },
            {
                id: 3,
                name: 'Чизбургер',
                category: 'burger',
                price: 350,
                description: 'Говяжья котлета, сыр чеддер, салат, помидор, соус',
                image: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
            },
            {
                id: 4,
                name: 'Кола',
                category: 'drinks',
                price: 100,
                description: 'Кола 0.5л',
                image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
            },
            {
                id: 5,
                name: 'Чизкейк',
                category: 'desserts',
                price: 250,
                description: 'Нью-Йорк чизкейк с ягодным соусом',
                image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
            }
        ];
    },
    
    saveProducts: (products) => {
        localStorage.setItem('products', JSON.stringify(products));
    },
    
    getOrders: () => {
        const orders = localStorage.getItem('orders');
        return orders ? JSON.parse(orders) : [];
    },
    
    saveOrders: (orders) => {
        localStorage.setItem('orders', JSON.stringify(orders));
    }
};