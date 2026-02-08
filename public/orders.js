function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function statusLabel(status) {
    const map = {
        pending: 'PENDING',
        processing: 'PROCESSING',
        shipped: 'SHIPPED',
        delivered: 'DELIVERED',
        cancelled: 'CANCELLED'
    };
    return map[status] || status.toUpperCase();
}

async function loadMyOrders() {
    if (!requireAuth()) return;

    const loading = document.getElementById('loading');
    const container = document.getElementById('ordersContainer');
    const countEl = document.getElementById('orderCount');

    if (loading) loading.style.display = 'block';

    try {
        const data = await apiCall('/orders/my-orders');
        const orders = data.data || [];

        countEl.textContent = `${orders.length} order${orders.length !== 1 ? 's' : ''}`;

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="or-empty">
                    <p class="or-empty__text">No orders yet</p>
                    <a href="index.html" class="or-empty__link">Continue Shopping</a>
                </div>`;
            return;
        }

        container.innerHTML = orders.map(order => {
            const canCancel = ['pending', 'processing'].includes(order.status);
            const itemsHtml = order.items.map(item => {
                const name = esc(item.product?.name || 'Unknown Product');
                const nameHtml = item.product?._id
                    ? `<a href="product.html?id=${item.product._id}" class="or-item__name or-item__name--link">${name}</a>`
                    : `<span class="or-item__name">${name}</span>`;
                return `
                <div class="or-item">
                    ${nameHtml}
                    <span class="or-item__qty">Qty: ${item.quantity}</span>
                    <span class="or-item__price">$${Number(item.price).toFixed(2)}</span>
                </div>
                <div class="co-divider"></div>
            `}).join('');

            return `
            <div class="or-order">
                <!-- Order Header -->
                <div class="or-order__header">
                    <div class="or-order__id">
                        <span class="or-order__label">Order</span>
                        <span class="or-order__number">#${order._id.substring(0, 8).toUpperCase()}</span>
                    </div>
                    <span class="or-order__status or-order__status--${order.status}">${statusLabel(order.status)}</span>
                </div>

                <div class="co-divider"></div>

                <!-- Items -->
                <div class="or-order__items">
                    ${itemsHtml}
                </div>

                <!-- Details Row -->
                <div class="or-order__details">
                    <div class="or-order__detail">
                        <span class="or-order__detail-label">Shipping</span>
                        <span class="or-order__detail-value">${esc(order.shippingAddress?.street || '—')}, ${esc(order.shippingAddress?.city || '')}</span>
                    </div>
                    <div class="or-order__detail">
                        <span class="or-order__detail-label">Payment</span>
                        <span class="or-order__detail-value">${esc(order.paymentMethod)}</span>
                    </div>
                    <div class="or-order__detail">
                        <span class="or-order__detail-label">Date</span>
                        <span class="or-order__detail-value">${formatDate(order.createdAt)}</span>
                    </div>
                </div>

                <div class="co-divider"></div>

                <!-- Total + Actions -->
                <div class="or-order__footer">
                    <span class="or-order__total">$${order.totalAmount.toFixed(2)}</span>
                    ${canCancel ? `<button class="or-order__cancel" onclick="cancelOrder('${order._id}')">Cancel order</button>` : ''}
                </div>
            </div>
        `}).join('');
    } catch (error) {
        container.innerHTML = `<div class="or-error">${error.message}</div>`;
    } finally {
        if (loading) loading.style.display = 'none';
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
        await apiCall(`/orders/${orderId}/cancel`, { method: 'PUT' });
        showToast('Order cancelled successfully');
        loadMyOrders();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadMyOrders();
});
