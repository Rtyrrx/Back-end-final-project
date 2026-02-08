function toggleAddProduct() {
    const form = document.getElementById('addProductForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

function updateAdminTime() {
    const els = document.querySelectorAll('.ap-time');
    const now = new Date();
    const t = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    els.forEach(el => el.textContent = t);
}
async function loadStats() {
    try {
        const [productsRes, ordersRes, usersRes, reviewsRes] = await Promise.all([
            apiCall('/products'),
            apiCall('/orders'),
            apiCall('/auth/users'),
            apiCall('/reviews')
        ]);

        const products = productsRes.data?.products || [];
        const orders = ordersRes.data || [];
        const users = usersRes.data?.users || [];
        const reviews = reviewsRes.data?.reviews || [];

        document.getElementById('totalProducts').textContent = products.length;
        document.getElementById('totalOrders').textContent = orders.length;
        document.getElementById('totalUsers').textContent = users.length;
        document.getElementById('totalReviews').textContent = reviewsRes.total || 0;
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadProductsTable() {
    const container = document.getElementById('productsTable');

    try {
        const data = await apiCall('/products');
        const products = data.data?.products || [];

        if (products.length === 0) {
            container.innerHTML = '<p class="ap-empty">NO PRODUCTS YET</p>';
            return;
        }

        container.innerHTML = `
            <table class="ap-table">
                <thead>
                    <tr>
                        <th>NAME</th>
                        <th>CATEGORY</th>
                        <th>PRICE</th>
                        <th>STOCK</th>
                        <th>RATING</th>
                        <th>ACTIONS</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${product.name}</td>
                            <td>${product.category}</td>
                            <td>$${product.price}</td>
                            <td>${product.stock}</td>
                            <td>${(product.averageRating || 0).toFixed(1)}</td>
                            <td class="ap-table__actions">
                                <button class="ap-btn ap-btn--sm" onclick="openEditModal('${product._id}')">EDIT</button>
                                <button class="ap-btn ap-btn--sm ap-btn--ghost" onclick="deleteProduct('${product._id}')">DEL</button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = `<p class="ap-empty">${error.message}</p>`;
    }
}
async function loadOrdersTable() {
    const container = document.getElementById('ordersTable');

    try {
        const data = await apiCall('/orders');
        const orders = data.data || [];

        if (orders.length === 0) {
            container.innerHTML = '<p class="ap-empty">NO ORDERS YET</p>';
            return;
        }

        container.innerHTML = `
            <table class="ap-table">
                <thead>
                    <tr>
                        <th>ORDER</th>
                        <th>CUSTOMER</th>
                        <th>TOTAL</th>
                        <th>STATUS</th>
                        <th>DATE</th>
                        <th>UPDATE</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>#${order._id.substring(0, 8)}</td>
                            <td>${order.user?.name || 'Unknown'}</td>
                            <td>$${order.totalAmount.toFixed(2)}</td>
                            <td><span class="ap-status ap-status--${order.status}">${order.status}</span></td>
                            <td>${new Date(order.createdAt).toLocaleDateString()}</td>
                            <td>
                                <select class="ap-field__input ap-field__select-sm" onchange="updateOrderStatus('${order._id}', this.value)">
                                    <option value="">—</option>
                                    <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                                    <option value="processing" ${order.status === 'processing' ? 'selected' : ''}>Processing</option>
                                    <option value="shipped" ${order.status === 'shipped' ? 'selected' : ''}>Shipped</option>
                                    <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        container.innerHTML = `<p class="ap-empty">${error.message}</p>`;
    }
}
document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const imageUrl = document.getElementById('productImage')?.value?.trim();

    const productData = {
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value,
        stock: parseInt(document.getElementById('productStock').value),
        images: [{ url: imageUrl || 'https://via.placeholder.com/300', alt: 'Product image' }]
    };

    try {
        await apiCall('/products', {
            method: 'POST',
            body: JSON.stringify(productData)
        });

        showToast('Product added successfully!');
        document.getElementById('productForm').reset();
        toggleAddProduct();
        loadProductsTable();
        loadStats();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

async function openEditModal(productId) {
    try {
        const data = await apiCall(`/products/${productId}`);
        const p = data.data?.product;
        if (!p) return showToast('Product not found', 'error');

        document.getElementById('editProductId').value = p._id;
        document.getElementById('editName').value = p.name;
        document.getElementById('editDescription').value = p.description;
        document.getElementById('editPrice').value = p.price;
        document.getElementById('editStock').value = p.stock;
        document.getElementById('editCategory').value = p.category;
        document.getElementById('editImage').value = p.images?.[0]?.url || '';

        document.getElementById('editProductModal').style.display = 'flex';
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function closeEditModal() {
    document.getElementById('editProductModal').style.display = 'none';
}

document.getElementById('editProductForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const productId = document.getElementById('editProductId').value;
    const imageUrl = document.getElementById('editImage').value.trim();

    const updateData = {
        name: document.getElementById('editName').value,
        description: document.getElementById('editDescription').value,
        price: parseFloat(document.getElementById('editPrice').value),
        stock: parseInt(document.getElementById('editStock').value),
        category: document.getElementById('editCategory').value,
        images: [{ url: imageUrl || 'https://via.placeholder.com/300', alt: 'Product image' }]
    };

    try {
        await apiCall(`/products/${productId}`, {
            method: 'PUT',
            body: JSON.stringify(updateData)
        });

        showToast('Product updated successfully!');
        closeEditModal();
        loadProductsTable();
        loadStats();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

document.getElementById('editProductModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeEditModal();
});

async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;

    try {
        await apiCall(`/products/${id}`, { method: 'DELETE' });
        showToast('Product deleted');
        loadProductsTable();
        loadStats();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function updateOrderStatus(orderId, status) {
    if (!status) return;

    try {
        await apiCall(`/orders/${orderId}`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
        showToast('Order status updated');
        loadOrdersTable();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (!requireAdmin()) return;

    updateAdminTime();
    setInterval(updateAdminTime, 60000);
    loadStats();
    loadProductsTable();
    loadOrdersTable();
});
