let currentProduct = null;
let allProducts = [];
let currentReviews = [];
let parsedDescDetails = [];

function getProductId() {
    return new URLSearchParams(window.location.search).get('id');
}

function renderTopBar() {
    const el = document.getElementById('idTopbarRight');
    if (!el) return;
    const fmt = () => {
        const now = new Date();
        return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    };
    el.textContent = fmt();
    setInterval(() => { el.textContent = fmt(); }, 30000);
}

async function loadProduct() {
    const productId = getProductId();
    if (!productId) {
        document.getElementById('productLoading').textContent = 'Item not found';
        return;
    }

    try {
        const data = await apiCall(`/products/${productId}`);
        currentProduct = data.data?.product;
        if (!currentProduct) {
            document.getElementById('productLoading').textContent = 'Item not found';
            return;
        }
        renderItem();
        loadNextItem();
        loadReviews();
    } catch (error) {
        document.getElementById('productLoading').textContent = error.message;
    }
}

function parseDescription(text) {
    if (!text) return { prose: '', details: [] };
    const lines = text.split(/\n/);
    const prose = [];
    const details = [];

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        const clean = trimmed.replace(/^[-•*]\s*/, '');

        const kvMatch = clean.match(/^([A-Za-z][^:]{0,40})\s*:\s*(.+)$/);
        if (kvMatch) {
            details.push([kvMatch[1].trim(), kvMatch[2].trim()]);
        } else {
            prose.push(trimmed);
        }
    }
    return { prose: prose.join(' '), details };
}

function renderItem() {
    const p = currentProduct;
    document.title = `${p.name} – MONOLITH`;

    renderThumbnails();

    const dims = buildDimensionString(p);
    const titleEl = document.getElementById('itemTitle');
    if (dims) {
        titleEl.innerHTML = `${esc(p.name)} <span class="id-titlerow__dims">(${esc(dims)})</span>`;
    } else {
        titleEl.textContent = p.name;
    }

    const { prose, details } = parseDescription(p.description || '');
    parsedDescDetails = details;
    const descEl = document.getElementById('itemDescription');
    descEl.textContent = prose;

    renderSpecs(parsedDescDetails);

    const orderBtn = document.getElementById('orderBtn');
    if (p.stock <= 0) {
        orderBtn.textContent = 'Currently unavailable';
        orderBtn.disabled = true;
        orderBtn.classList.add('id-cta--disabled');
    } else {
        orderBtn.textContent = 'Add to cart';
        orderBtn.addEventListener('click', () => {
            if (!isAuthenticated()) {
                showToast('Please sign in to add items', 'error');
                setTimeout(() => window.location.href = 'auth.html', 1000);
                return;
            }
            addToCart(currentProduct);
            showToast(`${currentProduct.name} added to cart`);
        });
    }

    document.getElementById('productLoading').style.display = 'none';
    document.getElementById('productContent').style.display = 'block';

    if (isAuthenticated()) {
        document.getElementById('writeReviewBtn').style.display = 'inline-block';
    }
}

function buildDimensionString(p) {
    if (p.dimensions) {
        const d = p.dimensions;
        if (d.width && d.height && d.depth) return `${d.width}x${d.depth}x${d.height}`;
        if (d.width && d.height) return `${d.width}x${d.height}`;
    }
    return '';
}

function renderThumbnails() {
    const strip = document.getElementById('thumbStrip');
    const images = currentProduct.images || [];
    const validImages = images.filter(img => img.url && !img.url.includes('placeholder') && !img.url.includes('example.com'));

    if (!validImages.length) {
        strip.innerHTML = `<div class="id-thumb id-thumb--active id-thumb--empty"></div>`;
        return;
    }

    strip.innerHTML = validImages.slice(0, 5).map((img, i) => {
        const activeClass = i === 0 ? ' id-thumb--active' : '';
        return `<div class="id-thumb${activeClass}" data-index="${i}">
            <img src="${esc(img.url)}" alt="${esc(img.alt || currentProduct.name)}" draggable="false">
        </div>`;
    }).join('');

    strip.querySelectorAll('.id-thumb').forEach(thumb => {
        thumb.addEventListener('click', () => {
            strip.querySelectorAll('.id-thumb').forEach(t => t.classList.remove('id-thumb--active'));
            thumb.classList.add('id-thumb--active');
        });
    });
}

function renderSpecs(descriptionDetails = []) {
    const p = currentProduct;
    const tbody = document.querySelector('#specsTable tbody');
    const rows = [];

    if (p.brand) rows.push(['Brand', p.brand]);
    if (p.category) rows.push(['Category', capitalize(p.category)]);
    if (p.dimensions?.depth) rows.push(['Depth', p.dimensions.depth]);
    if (p.dimensions?.width) rows.push(['Width', p.dimensions.width]);
    if (p.dimensions?.height) rows.push(['Height', p.dimensions.height]);
    if (p.material) rows.push(['Material', p.material]);
    if (p.finish) rows.push(['Finish', p.finish]);

    for (const [key, value] of descriptionDetails) {
        rows.push([key || '—', value]);
    }

    rows.push(['Stock', p.stock > 0 ? `${p.stock} available` : 'Out of stock']);
    rows.push(['Price', `$${Number(p.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}`]);
    if (p.averageRating) rows.push(['Rating', `${p.averageRating.toFixed(1)} / 5 (${p.numberOfReviews || 0} reviews)`]);

    tbody.innerHTML = rows.map(([label, value]) =>
        `<tr class="id-specs__row">
            <td class="id-specs__label">${esc(label)}</td>
            <td class="id-specs__value">${esc(String(value))}</td>
        </tr>`
    ).join('');
}

function renderStars(rating) {
    let s = '';
    for (let i = 1; i <= 5; i++) {
        s += `<span class="id-reviews__star ${i <= rating ? 'id-reviews__star--filled' : ''}">&#9733;</span>`;
    }
    return s;
}

async function loadReviews() {
    const productId = getProductId();
    const listEl = document.getElementById('reviewsList');
    const countEl = document.getElementById('reviewCount');

    try {
        const data = await apiCall(`/products/${productId}/reviews?limit=50`);
        currentReviews = data.data?.reviews || [];
        countEl.textContent = `(${currentReviews.length})`;

        if (currentReviews.length === 0) {
            listEl.innerHTML = '<p class="id-reviews__empty">No reviews yet. Be the first to review this item.</p>';
            return;
        }

        const user = getUser();
        const userId = user?._id || user?.id;
        listEl.innerHTML = currentReviews.map(r => {
            const reviewUserId = r.user?._id || r.user;
            const isOwner = userId && (reviewUserId === userId);
            const dateStr = new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

            return `
            <div class="id-review" data-id="${r._id}">
                <div class="id-review__header">
                    <div class="id-review__meta">
                        <span class="id-review__author">${esc(r.user?.name || 'Anonymous')}</span>
                        <span class="id-review__date">${dateStr}</span>
                    </div>
                    <div class="id-review__stars">${renderStars(r.rating)}</div>
                </div>
                <h4 class="id-review__title">${esc(r.title)}</h4>
                <p class="id-review__comment">${esc(r.comment)}</p>
                ${isOwner ? `
                <div class="id-review__actions">
                    <button class="id-review__edit-btn" onclick="startEdit('${r._id}')">Edit</button>
                    <button class="id-review__delete-btn" onclick="deleteReview('${r._id}')">Delete</button>
                </div>` : ''}
            </div>`;
        }).join('');
    } catch (error) {
        listEl.innerHTML = '<p class="id-reviews__empty">Unable to load reviews.</p>';
    }
}

function toggleReviewForm() {
    const wrap = document.getElementById('reviewFormWrap');
    const btn = document.getElementById('writeReviewBtn');
    const isHidden = wrap.style.display === 'none';
    wrap.style.display = isHidden ? 'block' : 'none';
    btn.textContent = isHidden ? 'CANCEL' : 'WRITE A REVIEW';
}

document.getElementById('starsInput')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-val]');
    if (!btn) return;
    const val = parseInt(btn.dataset.val);
    document.getElementById('reviewRating').value = val;
    document.querySelectorAll('.id-reviews__star-btn').forEach(s => {
        s.classList.toggle('id-reviews__star-btn--active', parseInt(s.dataset.val) <= val);
    });
});

document.getElementById('reviewForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const productId = getProductId();
    const rating = parseInt(document.getElementById('reviewRating').value);
    const title = document.getElementById('reviewTitle').value.trim();
    const comment = document.getElementById('reviewComment').value.trim();
    const editingId = document.getElementById('editingReviewId').value;

    if (rating < 1 || rating > 5) {
        showToast('Please select a rating', 'error');
        return;
    }

    try {
        if (editingId) {
            await apiCall(`/products/${productId}/reviews/${editingId}`, {
                method: 'PUT',
                body: JSON.stringify({ title, comment, rating })
            });
            showToast('Review updated');
        } else {
            await apiCall(`/products/${productId}/reviews`, {
                method: 'POST',
                body: JSON.stringify({ title, comment, rating })
            });
            showToast('Review submitted');
        }

        document.getElementById('reviewForm').reset();
        document.getElementById('reviewRating').value = '0';
        document.getElementById('editingReviewId').value = '';
        document.querySelectorAll('.id-reviews__star-btn').forEach(s => s.classList.remove('id-reviews__star-btn--active'));
        document.getElementById('reviewFormWrap').style.display = 'none';
        document.getElementById('writeReviewBtn').textContent = 'WRITE A REVIEW';
        document.getElementById('reviewSubmitBtn').textContent = 'SUBMIT REVIEW';
        document.getElementById('reviewCancelBtn').style.display = 'none';

        loadReviews();
        const data = await apiCall(`/products/${productId}`);
        currentProduct = data.data?.product;
        renderSpecs(parsedDescDetails);
    } catch (error) {
        showToast(error.message, 'error');
    }
});

function startEdit(reviewId) {
    const review = currentReviews.find(r => r._id === reviewId);
    if (!review) return;

    document.getElementById('editingReviewId').value = reviewId;
    document.getElementById('reviewTitle').value = review.title;
    document.getElementById('reviewComment').value = review.comment;
    document.getElementById('reviewRating').value = review.rating;
    document.getElementById('reviewSubmitBtn').textContent = 'UPDATE REVIEW';
    document.getElementById('reviewCancelBtn').style.display = 'inline-block';

    document.querySelectorAll('.id-reviews__star-btn').forEach(s => {
        s.classList.toggle('id-reviews__star-btn--active', parseInt(s.dataset.val) <= review.rating);
    });

    document.getElementById('reviewFormWrap').style.display = 'block';
    document.getElementById('writeReviewBtn').textContent = 'CANCEL';
    document.getElementById('reviewFormWrap').scrollIntoView({ behavior: 'smooth' });
}

function cancelEdit() {
    document.getElementById('editingReviewId').value = '';
    document.getElementById('reviewForm').reset();
    document.getElementById('reviewRating').value = '0';
    document.querySelectorAll('.id-reviews__star-btn').forEach(s => s.classList.remove('id-reviews__star-btn--active'));
    document.getElementById('reviewSubmitBtn').textContent = 'SUBMIT REVIEW';
    document.getElementById('reviewCancelBtn').style.display = 'none';
    document.getElementById('reviewFormWrap').style.display = 'none';
    document.getElementById('writeReviewBtn').textContent = 'WRITE A REVIEW';
}

async function deleteReview(reviewId) {
    if (!confirm('Delete this review?')) return;
    const productId = getProductId();
    try {
        await apiCall(`/products/${productId}/reviews/${reviewId}`, { method: 'DELETE' });
        showToast('Review deleted');
        loadReviews();
        const data = await apiCall(`/products/${productId}`);
        currentProduct = data.data?.product;
        renderSpecs(parsedDescDetails);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function loadNextItem() {
    try {
        const data = await apiCall('/products');
        allProducts = data.data?.products || [];
        const idx = allProducts.findIndex(p => p._id === currentProduct._id);
        const next = allProducts[idx + 1] || allProducts[0];
        if (next && next._id !== currentProduct._id) {
            document.getElementById('nextItemName').textContent = next.name;
            document.getElementById('nextItemLink').href = `product.html?id=${next._id}`;
            document.getElementById('nextItem').style.display = 'block';
        }
    } catch (e) {
    }
}

document.getElementById('orderForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const productId = document.getElementById('orderProductId').value;
    const quantity = parseInt(document.getElementById('quantity').value);
    const street = document.getElementById('street').value;
    const city = document.getElementById('city').value;
    const zipCode = document.getElementById('zipCode').value;
    const paymentMethod = document.getElementById('paymentMethod').value;

    try {
        await apiCall('/orders', {
            method: 'POST',
            body: JSON.stringify({
                items: [{ product: productId, quantity }],
                shippingAddress: { street, city, zipCode, country: 'USA' },
                paymentMethod
            })
        });
        showToast('Order placed successfully!');
        closeOrderModal();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

function esc(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
}

function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

document.addEventListener('DOMContentLoaded', () => {
    renderTopBar();
    loadProduct();
});
