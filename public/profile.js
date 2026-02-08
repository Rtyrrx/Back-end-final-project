function updateProfileTime() {
    const els = document.querySelectorAll('.pp-time');
    const now = new Date();
    const t = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    els.forEach(el => el.textContent = t);
}

async function loadProfile() {
    if (!requireAuth()) return;

    const user = getUser();
    if (!user) {
        window.location.href = 'auth.html';
        return;
    }

    const setEl = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };

    setEl('profileName', user.name);
    setEl('displayName', user.name);
    setEl('displayEmail', user.email);
    setEl('displayRole', user.role === 'admin' ? 'Administrator' : 'Customer');
    setEl('userName', user.name);

    if (user.role === 'admin') {
        const adminNav = document.getElementById('adminNav');
        if (adminNav) adminNav.style.display = 'block';
    }

    loadRecentOrders();
}

async function loadRecentOrders() {
    const container = document.getElementById('recentOrders');
    if (!container) return;

    try {
        const data = await apiCall('/orders/my-orders');
        const orders = data.data || [];

        if (orders.length === 0) {
            container.innerHTML = '<p class="ap-empty">NO ORDERS YET — <a href="index.html" style="text-decoration:underline;color:inherit;">START BROWSING</a></p>';
            return;
        }

        container.innerHTML = orders.slice(0, 5).map(order => `
            <div class="pp-order">
                <div class="pp-order__row">
                    <span class="pp-order__code">#${order._id.substring(0, 8)}</span>
                    <span class="pp-order__detail">${order.items.length} item(s)</span>
                    <span class="pp-order__detail">$${order.totalAmount.toFixed(2)}</span>
                    <span class="ap-status ap-status--${order.status}">${order.status}</span>
                    <span class="pp-order__date">${new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        container.innerHTML = `<p class="ap-empty">${error.message}</p>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    updateProfileTime();
    setInterval(updateProfileTime, 60000);
    loadProfile();
});
