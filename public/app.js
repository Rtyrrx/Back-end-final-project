const API_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : '/api';

function getToken() {
    return localStorage.getItem('token');
}

function setToken(token) {
    localStorage.setItem('token', token);
}

function removeToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
}

function getUser() {
    try {
        const raw = localStorage.getItem('user');
        if (!raw || raw === 'undefined' || raw === 'null') return null;
        return JSON.parse(raw);
    } catch (e) {
        localStorage.removeItem('user');
        return null;
    }
}

function setUser(user) {
    if (!user) return;
    localStorage.setItem('user', JSON.stringify(user));
}

function isAuthenticated() {
    return !!getToken() && !!getUser();
}

function isAdmin() {
    const user = getUser();
    return user && user.role === 'admin';
}

async function apiCall(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                removeToken();
            }
            throw new Error(data.message || 'Something went wrong');
        }

        return data;
    } catch (error) {
        throw error;
    }
}

function updateNav() {
    const user = getUser();
    const loginNav = document.getElementById('loginNav');
    const profileNav = document.getElementById('profileNav');
    const ordersNav = document.getElementById('ordersNav');
    const adminNav = document.getElementById('adminNav');
    const cartNav = document.getElementById('cartNav');
    const userName = document.getElementById('userName');
    const logoutNav = document.getElementById('logoutNav');

    if (user) {
        if (loginNav) loginNav.style.display = 'none';
        if (profileNav) {
            profileNav.style.display = 'block';
            if (userName) userName.textContent = user.name;
        }
        if (ordersNav) ordersNav.style.display = 'block';
        if (cartNav) cartNav.style.display = 'block';
        if (logoutNav) logoutNav.style.display = 'block';
        if (adminNav) adminNav.style.display = user.role === 'admin' ? 'block' : 'none';
    } else {
        if (loginNav) loginNav.style.display = 'block';
        if (profileNav) profileNav.style.display = 'none';
        if (ordersNav) ordersNav.style.display = 'none';
        if (cartNav) cartNav.style.display = 'none';
        if (adminNav) adminNav.style.display = 'none';
        if (logoutNav) logoutNav.style.display = 'none';
    }
}

function logout() {
    removeToken();
    showToast('Signed out successfully');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 500);
}

function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    const toast = document.createElement('div');
    toast.style.cssText = 'padding:12px 20px;margin-bottom:8px;border-radius:4px;font-size:14px;color:#fff;opacity:0;transition:opacity 0.3s;';
    toast.style.background = type === 'error' ? '#D32F2F' : '#2E7D32';
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => { toast.style.opacity = '1'; }, 10);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.style.cssText = 'position:fixed;top:32px;right:32px;z-index:9999;width:320px;';
    document.body.appendChild(container);
    return container;
}

function requireAuth() {
    if (!isAuthenticated()) {
        showToast('Please sign in to access this page', 'error');
        setTimeout(() => {
            window.location.href = 'auth.html';
        }, 1000);
        return false;
    }
    return true;
}

function requireAdmin() {
    if (!isAuthenticated()) {
        showToast('Please sign in', 'error');
        setTimeout(() => { window.location.href = 'auth.html'; }, 1000);
        return false;
    }
    if (!isAdmin()) {
        showToast('Admin access required', 'error');
        setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        return false;
    }
    return true;
}

function openOrderModal(productId, productName) {
    const modal = document.getElementById('orderModal');
    if (!modal) return;
    document.getElementById('orderProductId').value = productId;
    document.getElementById('orderProductName').textContent = productName;
    modal.style.display = 'flex';
}

function closeOrderModal() {
    const modal = document.getElementById('orderModal');
    if (!modal) return;
    modal.style.display = 'none';
    const form = document.getElementById('orderForm');
    if (form) form.reset();
}

window.addEventListener('click', (e) => {
    const modal = document.getElementById('orderModal');
    if (e.target === modal) {
        closeOrderModal();
    }
});

function getCart() {
    try {
        const raw = localStorage.getItem('cart');
        if (!raw || raw === 'undefined' || raw === 'null') return [];
        return JSON.parse(raw);
    } catch (e) {
        localStorage.removeItem('cart');
        return [];
    }
}

function addToCart(product) {
    const cart = getCart();
    const id = product._id || product.productId;
    const existing = cart.find(item => item.productId === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            productId: id,
            name: product.name,
            price: Number(product.price),
            quantity: 1,
            image: product.images?.[0]?.url || product.image || ''
        });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    return cart;
}

function removeFromCart(productId) {
    let cart = getCart();
    cart = cart.filter(item => item.productId !== productId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    return cart;
}

function clearCart() {
    localStorage.removeItem('cart');
    updateCartBadge();
}

function getCartCount() {
    return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

function updateCartBadge() {
    const el = document.getElementById('cartCount');
    if (el) {
        const c = getCartCount();
        el.textContent = c > 0 ? `(${c})` : '';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const rawToken = localStorage.getItem('token');
    const rawUser = localStorage.getItem('user');
    if (rawToken === 'undefined' || rawToken === 'null') localStorage.removeItem('token');
    if (rawUser === 'undefined' || rawUser === 'null') localStorage.removeItem('user');

    updateNav();
    updateCartBadge();
});
