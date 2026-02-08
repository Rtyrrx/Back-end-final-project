let shippingCost = 0;
let discount = 0;

function loadCheckout() {
    if (!requireAuth()) return;

    const cart = getCart();
    renderBagItems(cart);
    calculateTotals(cart);
    prefillUserInfo();

    const prompt = document.getElementById('loginPrompt');
    if (prompt && isAuthenticated()) prompt.style.display = 'none';
}

function renderBagItems(cart) {
    const container = document.getElementById('bagItems');
    const titleEl = document.getElementById('bagTitle');
    const emptyEl = document.getElementById('emptyBag');
    const submitBtn = document.getElementById('placeOrderBtn');

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    titleEl.textContent = `Shopping Bag (${totalItems})`;

    if (cart.length === 0) {
        container.style.display = 'none';
        emptyEl.style.display = 'block';
        submitBtn.disabled = true;
        return;
    }

    emptyEl.style.display = 'none';
    container.style.display = 'block';

    container.innerHTML = cart.map(item => {
        const imgSrc = item.image && !item.image.includes('placeholder') && !item.image.includes('example.com')
            ? item.image : '';
        return `
        <div class="co-bag-item">
            <div class="co-bag-item__thumb">
                ${imgSrc
                ? `<img src="${esc(imgSrc)}" alt="${esc(item.name)}" onerror="this.style.display='none'">`
                : '<span class="co-bag-item__placeholder"></span>'}
            </div>
            <div class="co-bag-item__info">
                <span class="co-bag-item__name">${esc(item.name)}</span>
                <div class="co-bag-item__meta">
                    <span>Qty: ${item.quantity}</span>
                    <span>$${Number(item.price).toFixed(2)} ea.</span>
                </div>
                <button class="co-bag-item__remove" onclick="removeItemFromCheckout('${item.productId}')">Remove</button>
            </div>
            <span class="co-bag-item__price">$${(item.price * item.quantity).toFixed(2)}</span>
        </div>
        <div class="co-divider"></div>
        `;
    }).join('');
}

function removeItemFromCheckout(productId) {
    const cart = removeFromCart(productId);
    renderBagItems(cart);
    calculateTotals(cart);
}

function calculateTotals(cart) {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const expressRadio = document.querySelector('input[name="delivery"][value="express"]');
    shippingCost = expressRadio && expressRadio.checked ? 50 : 0;

    const total = subtotal + shippingCost - discount;

    document.getElementById('subtotalValue').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('shippingValue').textContent = shippingCost > 0 ? `$${shippingCost.toFixed(2)}` : 'Free';
    document.getElementById('discountValue').textContent = discount > 0 ? `-$${discount.toFixed(2)}` : '$0.00';
    document.getElementById('totalValue').textContent = `$${total.toFixed(2)}`;
}

function prefillUserInfo() {
    const user = getUser();
    if (!user) return;
    const emailInput = document.querySelector('input[name="email"]');
    const firstNameInput = document.querySelector('input[name="first_name"]');
    if (emailInput && user.email) emailInput.value = user.email;
    if (firstNameInput && user.name) {
        const parts = user.name.split(' ');
        firstNameInput.value = parts[0] || '';
        const lastNameInput = document.querySelector('input[name="last_name"]');
        if (lastNameInput && parts.length > 1) lastNameInput.value = parts.slice(1).join(' ');
    }
}

function handlePaymentToggle() {
    const cardFields = document.getElementById('cardFields');
    const cardRadio = document.querySelector('input[name="payment_method"][value="card"]');
    if (cardFields) {
        cardFields.style.display = cardRadio && cardRadio.checked ? 'block' : 'none';
    }
}

function handleDeliveryChange() {
    calculateTotals(getCart());
}

function handlePromo() {
    const input = document.getElementById('promoInput');
    const code = input.value.trim().toUpperCase();
    if (!code) return;

    if (code === 'SAVE10') {
        const subtotal = getCart().reduce((sum, item) => sum + (item.price * item.quantity), 0);
        discount = subtotal * 0.10;
        showToast('Promo code applied — 10% off');
    } else {
        discount = 0;
        showToast('Invalid promo code', 'error');
    }
    calculateTotals(getCart());
}

async function placeOrder() {
    const cart = getCart();
    if (cart.length === 0) {
        showToast('Your bag is empty', 'error');
        return;
    }

    const consent = document.querySelector('input[name="consent"]');
    if (!consent || !consent.checked) {
        showToast('Please agree to data processing', 'error');
        return;
    }

    const address = document.querySelector('input[name="address"]')?.value.trim();
    const city = document.querySelector('input[name="city"]')?.value.trim();
    const zip = document.querySelector('input[name="zip"]')?.value.trim();
    const country = document.querySelector('select[name="country"]')?.value || 'US';
    const paymentMethod = document.querySelector('input[name="payment_method"]:checked')?.value || 'card';

    if (!address || !city || !zip) {
        showToast('Please fill in all shipping fields', 'error');
        return;
    }

    const btn = document.getElementById('placeOrderBtn');
    btn.disabled = true;
    btn.textContent = 'PROCESSING...';

    try {
        const orderData = {
            items: cart.map(item => ({ product: item.productId, quantity: item.quantity })),
            shippingAddress: { street: address, city, zipCode: zip, country },
            paymentMethod
        };

        await apiCall('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });

        clearCart();
        showToast('Order placed successfully!');
        setTimeout(() => {
            window.location.href = 'orders.html';
        }, 1500);
    } catch (error) {
        showToast(error.message, 'error');
        btn.disabled = false;
        btn.textContent = 'PAY AND PLACE ORDER';
    }
}

function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
}

document.addEventListener('DOMContentLoaded', () => {
    loadCheckout();

    document.querySelectorAll('input[name="payment_method"]').forEach(radio => {
        radio.addEventListener('change', handlePaymentToggle);
    });

    document.querySelectorAll('input[name="delivery"]').forEach(radio => {
        radio.addEventListener('change', handleDeliveryChange);
    });

    document.getElementById('promoBtn')?.addEventListener('click', handlePromo);
    document.getElementById('promoInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); handlePromo(); }
    });

    document.getElementById('placeOrderBtn')?.addEventListener('click', placeOrder);
});
