let allProducts = [];
let currentView = 'img';
let currentDensity = 4;
let currentSort = '';
let currentCategory = '';

async function loadProducts() {
    const productsGrid = document.getElementById('productsGrid');

    try {
        const data = await apiCall('/products');
        allProducts = data.data?.products || [];
        populateCategories();
        applyFilters();
        updateProgress();
    } catch (error) {
        console.error('Error loading products:', error);
        if (productsGrid) {
            productsGrid.innerHTML = '<p class="sp-empty">Unable to load archive</p>';
        }
    }
}

function populateCategories() {
    const select = document.getElementById('categoryFilter');
    if (!select) return;
    const cats = [...new Set(allProducts.map(p => p.category).filter(Boolean))].sort();
    select.innerHTML = '<option value="">ALL</option>' +
        cats.map(c => `<option value="${c}">${c.toUpperCase()}</option>`).join('');
}

function applyFilters() {
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase();
    let filtered = allProducts.filter(p => {
        const matchSearch = !search ||
            p.name.toLowerCase().includes(search) ||
            p.description.toLowerCase().includes(search) ||
            p.category.toLowerCase().includes(search);
        const matchCategory = !currentCategory || p.category === currentCategory;
        return matchSearch && matchCategory;
    });

    if (currentSort === 'price-asc') filtered.sort((a, b) => a.price - b.price);
    else if (currentSort === 'price-desc') filtered.sort((a, b) => b.price - a.price);
    else if (currentSort === 'rating') filtered.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
    else if (currentSort === 'newest') filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    displayProducts(filtered);
}

function displayProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;

    if (!products || !Array.isArray(products) || products.length === 0) {
        productsGrid.innerHTML = '<p class="sp-empty">No items in archive</p>';
        return;
    }

    if (currentView === 'img') {
        productsGrid.className = `sp-grid sp-grid--${currentDensity}`;
        productsGrid.innerHTML = products.map((product, i) => {
            const idx = String(i + 1).padStart(3, '0');
            const imgUrl = product.images?.[0]?.url;
            const hasImage = imgUrl && !imgUrl.includes('placeholder') && !imgUrl.includes('example.com');
            const imageHtml = hasImage
                ? `<img src="${imgUrl}" alt="${product.name}" class="sp-tile__img" onerror="this.style.display='none'">`
                : '';

            return `
            <a href="product.html?id=${product._id}" class="sp-tile">
                <span class="sp-tile__label">${product.category || 'Object'}</span>
                <div class="sp-tile__image-wrap">${imageHtml}</div>
                <div class="sp-tile__meta">
                    <span class="sp-tile__code">M_${idx}</span>
                    <span class="sp-tile__type">${product.name}</span>
                </div>
            </a>`;
        }).join('');
    } else {
        productsGrid.className = 'sp-list';
        productsGrid.innerHTML = products.map((product, i) => {
            const idx = String(i + 1).padStart(3, '0');
            return `
            <a href="product.html?id=${product._id}" class="sp-list-item">
                <span class="sp-list-item__code">M_${idx}</span>
                <span class="sp-list-item__name">${product.name}</span>
                <span class="sp-list-item__category">${product.category || 'Object'}</span>
                <span class="sp-list-item__desc">${product.description.substring(0, 120)}</span>
            </a>`;
        }).join('');
    }
}

function setDensity(cols) {
    currentDensity = cols;
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    if (currentView === 'img') {
        grid.className = `sp-grid sp-grid--${cols}`;
    }
}

function updateProgress() {
    const el = document.getElementById('spProgress');
    if (el && allProducts.length > 0) {
        el.textContent = `${allProducts.length} items`;
    }
}

function updateTime() {
    const el = document.getElementById('spTime');
    if (el) {
        const now = new Date();
        el.textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    }
}

document.getElementById('searchInput')?.addEventListener('input', () => {
    applyFilters();
});

document.getElementById('sortSelect')?.addEventListener('change', (e) => {
    currentSort = e.target.value;
    applyFilters();
});

document.getElementById('categoryFilter')?.addEventListener('change', (e) => {
    currentCategory = e.target.value;
    applyFilters();
});

document.getElementById('viewToggle')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-val]');
    if (!btn) return;

    currentView = btn.dataset.val;
    document.querySelectorAll('.sp-toggle__option').forEach(opt => {
        opt.classList.toggle('sp-toggle__option--active', opt.dataset.val === currentView);
    });
    displayProducts(allProducts);
});

document.getElementById('viewSlider')?.addEventListener('input', (e) => {
    setDensity(parseInt(e.target.value));
});

function handleAddToCart(productId) {
    if (!isAuthenticated()) {
        showToast('Please sign in to add items', 'error');
        setTimeout(() => window.location.href = 'auth.html', 1000);
        return;
    }
    const product = allProducts.find(p => p._id === productId);
    if (!product) return;
    addToCart(product);
    showToast(`${product.name} added to cart`);
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productsGrid')) {
        loadProducts();
        updateTime();
        setInterval(updateTime, 60000);
    }
});
