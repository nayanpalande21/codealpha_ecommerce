/**
 * ShopNest – Frontend App
 * Single-page application logic
 */

const API = '/api';

const App = (() => {

  // ── State ──────────────────────────────────────────────
  let state = {
    products: [],
    cart: [],          // local cart (synced with server if logged in)
    user: null,
    token: null,
    currentCategory: 'All',
    currentSort: '',
    searchQuery: '',
    qtyMap: {},        // productId → selected qty on detail page
  };

  // ── Init ──────────────────────────────────────────────
  async function init() {
    // Restore session
    const storedToken = localStorage.getItem('sn_token');
    const storedUser  = localStorage.getItem('sn_user');
    if (storedToken && storedUser) {
      state.token = storedToken;
      state.user  = JSON.parse(storedUser);
      updateAuthUI();
      await syncCart();
    } else {
      loadCartFromStorage();
    }

    // Load products and render home
    await loadProducts();
    renderFeatured();
    renderCategoryFilters();
    updateCartCount();
  }

  // ── Navigation ─────────────────────────────────────────
  function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const el = document.getElementById(`page-${page}`);
    if (el) el.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (page === 'products') renderProducts();
    if (page === 'cart')     renderCart();
    if (page === 'orders')   renderOrders();
  }

  // ── Products API ───────────────────────────────────────
  // MongoDB documents use "_id" instead of "id" — normalize so the
  // rest of the app can keep using p.id everywhere without changes.
  function normalizeProduct(p) {
    return { ...p, id: p.id || p._id };
  }

  async function loadProducts() {
    try {
      const res = await fetch(`${API}/products`);
      const data = await res.json();
      state.products = data.map(normalizeProduct);
    } catch (e) {
      console.error('Could not load products', e);
    }
  }

  async function fetchProducts(params = {}) {
    const q = new URLSearchParams();
    if (params.category && params.category !== 'All') q.set('category', params.category);
    if (params.search)   q.set('search', params.search);
    if (params.sort)     q.set('sort', params.sort);
    const res = await fetch(`${API}/products?${q}`);
    const data = await res.json();
    return data.map(normalizeProduct);
  }

  // ── Render: Featured ──────────────────────────────────
  function renderFeatured() {
    const grid = document.getElementById('featuredGrid');
    const featured = state.products.slice(0, 4);
    grid.innerHTML = featured.map(productCard).join('');
  }

  // ── Render: Products Page ─────────────────────────────
  async function renderProducts() {
    const grid = document.getElementById('productsGrid');
    const count = document.getElementById('productCount');
    grid.innerHTML = '<div class="spinner"></div>';

    const products = await fetchProducts({
      category: state.currentCategory,
      search:   state.searchQuery,
      sort:     state.currentSort
    });

    count.textContent = `${products.length} product${products.length !== 1 ? 's' : ''} found`;
    grid.innerHTML = products.length
      ? products.map(productCard).join('')
      : `<div style="grid-column:1/-1;text-align:center;padding:60px 0;color:var(--text-muted)">No products found. Try a different filter.</div>`;
  }

  function productCard(p) {
    const discount = Math.round((1 - p.price / p.originalPrice) * 100);
    return `
    <div class="product-card" onclick="App.showDetail('${p.id}')">
      <div class="product-card-img">
        <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.src='https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80'" />
        ${p.badge ? `<span class="product-badge${p.badge==='New'?' new':''}">${p.badge}</span>` : ''}
      </div>
      <div class="product-card-body">
        <p class="product-category">${p.category}</p>
        <h3 class="product-name">${p.name}</h3>
        <div class="product-rating">
          <span class="stars">${starIcons(p.rating)}</span>
          <span class="rating-count">(${p.reviews.toLocaleString()})</span>
        </div>
        <div class="product-price">
          <span class="price-current">₹${p.price.toLocaleString()}</span>
          <span class="price-original">₹${p.originalPrice.toLocaleString()}</span>
          <span class="price-discount">${discount}% off</span>
        </div>
        <button class="add-to-cart-btn" onclick="event.stopPropagation(); App.addToCart('${p.id}', 1)">
          Add to Cart
        </button>
      </div>
    </div>`;
  }

  // ── Product Detail ─────────────────────────────────────
  async function showDetail(id) {
    showPage('detail');
    const detail = document.getElementById('productDetail');
    detail.innerHTML = '<div class="spinner"></div>';

    try {
      const res = await fetch(`${API}/products/${id}`);
      const p   = normalizeProduct(await res.json());
      state.qtyMap[id] = 1;

      const discount = Math.round((1 - p.price / p.originalPrice) * 100);
      detail.innerHTML = `
      <button class="detail-back" onclick="history.back()">
        ← Back
      </button>
      <div class="detail-grid">
        <div>
          <div class="detail-img-main">
            <img src="${p.image}" alt="${p.name}" onerror="this.src='https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80'" />
          </div>
        </div>
        <div>
          <p class="detail-category">${p.category}</p>
          <h1 class="detail-title">${p.name}</h1>
          <div class="product-rating">
            <span class="stars">${starIcons(p.rating)}</span>
            <span class="rating-count">${p.rating} · ${p.reviews.toLocaleString()} reviews</span>
          </div>
          <div class="detail-price">
            <span class="current">₹${p.price.toLocaleString()}</span>
            <span class="original">₹${p.originalPrice.toLocaleString()}</span>
            <span class="savings">Save ${discount}%</span>
          </div>
          <p class="detail-desc">${p.description}</p>
          <p class="detail-stock">✓ ${p.stock} left in stock</p>
          <div class="detail-actions">
            <div class="qty-control">
              <button class="qty-btn" onclick="App.changeQty('${p.id}', -1)">−</button>
              <span class="qty-num" id="qty-${p.id}">1</span>
              <button class="qty-btn" onclick="App.changeQty('${p.id}', 1)">+</button>
            </div>
            <button class="btn btn-primary" onclick="App.addToCart('${p.id}', App.getQty('${p.id}'))">
              Add to Cart
            </button>
            <button class="btn btn-ghost" onclick="App.addToCart('${p.id}', App.getQty('${p.id}')); App.showPage('cart')">
              Buy Now
            </button>
          </div>
        </div>
      </div>`;
    } catch (e) {
      detail.innerHTML = '<p style="text-align:center;padding:60px">Product not found.</p>';
    }
  }

  function changeQty(id, delta) {
    state.qtyMap[id] = Math.max(1, (state.qtyMap[id] || 1) + delta);
    const el = document.getElementById(`qty-${id}`);
    if (el) el.textContent = state.qtyMap[id];
  }

  function getQty(id) {
    return state.qtyMap[id] || 1;
  }

  // ── Cart ───────────────────────────────────────────────
  function loadCartFromStorage() {
    try { state.cart = JSON.parse(localStorage.getItem('sn_cart')) || []; }
    catch { state.cart = []; }
  }
  function saveCartToStorage() {
    localStorage.setItem('sn_cart', JSON.stringify(state.cart));
  }

  async function syncCart() {
    try {
      const res = await authFetch(`${API}/cart`);
      if (res.ok) state.cart = await res.json();
    } catch {}
  }

  async function addToCart(productId, qty = 1) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    if (state.token) {
      try {
        const res = await authFetch(`${API}/cart`, 'POST', {
          productId, quantity: qty,
          name: product.name, price: product.price, image: product.image
        });
        if (res.ok) state.cart = await res.json();
        else console.error('Add to cart failed:', await res.json());
      } catch (err) {
        console.error('Add to cart request error:', err);
      }
    } else {
      const idx = state.cart.findIndex(i => i.productId === productId);
      if (idx > -1) {
        state.cart[idx].quantity += qty;
      } else {
        state.cart.push({ productId, quantity: qty, name: product.name, price: product.price, image: product.image });
      }
      saveCartToStorage();
    }

    updateCartCount();
    toast(`${product.name} added to cart!`, 'success');
  }

  async function updateCartQty(productId, newQty) {
    if (state.token) {
      try {
        const res = await authFetch(`${API}/cart/${productId}`, 'PUT', { quantity: newQty });
        if (res.ok) state.cart = await res.json();
      } catch {}
    } else {
      const idx = state.cart.findIndex(i => i.productId === productId);
      if (idx > -1) {
        if (newQty <= 0) state.cart.splice(idx, 1);
        else state.cart[idx].quantity = newQty;
      }
      saveCartToStorage();
    }
    updateCartCount();
    renderCart();
  }

  async function removeFromCart(productId) {
    if (state.token) {
      try {
        const res = await authFetch(`${API}/cart/${productId}`, 'DELETE');
        if (res.ok) state.cart = await res.json();
      } catch {}
    } else {
      state.cart = state.cart.filter(i => i.productId !== productId);
      saveCartToStorage();
    }
    updateCartCount();
    renderCart();
  }

  function updateCartCount() {
    const total = state.cart.reduce((s, i) => s + i.quantity, 0);
    document.getElementById('cartCount').textContent = total;
  }

  function renderCart() {
    const itemsEl   = document.getElementById('cartItems');
    const summaryEl = document.getElementById('orderSummary');

    if (!state.cart.length) {
      itemsEl.innerHTML = `
        <div class="empty-cart">
          <h3>Your cart is empty</h3>
          <p>Looks like you haven't added anything yet.</p>
          <button class="btn btn-primary" onclick="App.showPage('products')">Start Shopping</button>
        </div>`;
      summaryEl.innerHTML = '';
      return;
    }

    itemsEl.innerHTML = state.cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-img">
          <img src="${item.image}" alt="${item.name}" onerror="this.src='https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&q=80'" />
        </div>
        <div>
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-price">₹${item.price.toLocaleString()} each</p>
          <div class="qty-control" style="margin-top:10px;width:fit-content">
            <button class="qty-btn" onclick="App.updateCartQty('${item.productId}', ${item.quantity - 1})">−</button>
            <span class="qty-num">${item.quantity}</span>
            <button class="qty-btn" onclick="App.updateCartQty('${item.productId}', ${item.quantity + 1})">+</button>
          </div>
        </div>
        <div class="cart-item-right">
          <span class="cart-item-total">₹${(item.price * item.quantity).toLocaleString()}</span>
          <button class="remove-btn" onclick="App.removeFromCart('${item.productId}')">Remove</button>
        </div>
      </div>`).join('');

    const subtotal = state.cart.reduce((s, i) => s + i.price * i.quantity, 0);
    const shipping = subtotal >= 999 ? 0 : 99;
    const total    = subtotal + shipping;

    summaryEl.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><span>₹${subtotal.toLocaleString()}</span></div>
      <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:var(--success)">Free</span>' : '₹' + shipping}</span></div>
      <div class="summary-row total"><span>Total</span><span>₹${total.toLocaleString()}</span></div>
      ${subtotal < 999 ? `<p class="free-ship">Add ₹${(999 - subtotal).toLocaleString()} more for free shipping!</p>` : '<p class="free-ship">🎉 You qualify for free shipping!</p>'}`;
  }

  // ── Orders ────────────────────────────────────────────
  async function placeOrder() {
    if (!state.user) {
      toast('Please sign in to place an order', 'error');
      showPage('auth');
      return;
    }
    if (!state.cart.length) {
      toast('Your cart is empty', 'error');
      return;
    }

    try {
      const res = await authFetch(`${API}/orders`, 'POST', {
        items: state.cart,
        address: 'Default Address, Mumbai, India',
        paymentMethod: 'COD'
      });
      const data = await res.json(); // always read the body, success or error

      if (res.ok) {
        // Clear cart
        await authFetch(`${API}/cart`, 'DELETE');
        state.cart = [];
        saveCartToStorage();
        updateCartCount();
        toast(`Order ${data.id} placed successfully! 🎉`, 'success');
        showPage('orders');
      } else {
        console.error('Order failed:', data);
        toast(data.message ? `${data.message}: ${data.error || ''}` : 'Failed to place order. Try again.', 'error');
      }
    } catch (err) {
      console.error('Order request error:', err);
      toast('Something went wrong. Try again.', 'error');
    }
  }

  async function renderOrders() {
    const el = document.getElementById('ordersList');
    if (!state.user) {
      el.innerHTML = `<div style="text-align:center;padding:60px">
        <h3>Sign in to view your orders</h3>
        <button class="btn btn-primary" style="margin-top:16px" onclick="App.showPage('auth')">Sign In</button>
      </div>`;
      return;
    }

    el.innerHTML = '<div class="spinner"></div>';
    try {
      const res    = await authFetch(`${API}/orders`);
      const orders = await res.json();

      if (!orders.length) {
        el.innerHTML = `<div style="text-align:center;padding:60px;color:var(--text-muted)">
          <h3>No orders yet</h3>
          <p>Your order history will appear here.</p>
          <button class="btn btn-primary" style="margin-top:16px" onclick="App.showPage('products')">Shop Now</button>
        </div>`;
        return;
      }

      el.innerHTML = orders.map(o => `
        <div class="order-card">
          <div class="order-card-header">
            <span class="order-id">${o.id}</span>
            <span class="order-status">${o.status}</span>
          </div>
          <div class="order-items-preview">
            ${o.items.slice(0, 4).map(i => `
              <div class="order-item-img">
                <img src="${i.image}" alt="${i.name}" style="width:60px;height:60px;object-fit:cover;border-radius:8px;" onerror="this.src='https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=100&q=80'" />
              </div>`).join('')}
          </div>
          <div class="order-footer">
            <span>${new Date(o.placedAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })} · ${o.items.length} item${o.items.length !== 1 ? 's' : ''} · ${o.paymentMethod}</span>
            <span class="order-total">₹${o.total.toLocaleString()}</span>
          </div>
        </div>`).join('');
    } catch {
      el.innerHTML = '<p style="color:var(--danger);text-align:center;padding:40px">Failed to load orders.</p>';
    }
  }

  // ── Auth ───────────────────────────────────────────────
  async function login() {
    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errEl    = document.getElementById('loginError');
    errEl.textContent = '';

    if (!email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }

    try {
      const res  = await fetch(`${API}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) { errEl.textContent = data.message || 'Login failed.'; return; }

      setSession(data.token, data.user);
      await syncCart();
      toast(`Welcome back, ${data.user.name}!`, 'success');
      showPage('home');
    } catch {
      errEl.textContent = 'Network error. Is the server running?';
    }
  }

  async function register() {
    const name     = document.getElementById('regName').value.trim();
    const email    = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const errEl    = document.getElementById('regError');
    errEl.textContent = '';

    if (!name || !email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }
    if (password.length < 6)          { errEl.textContent = 'Password must be at least 6 characters.'; return; }

    try {
      const res  = await fetch(`${API}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (!res.ok) { errEl.textContent = data.message || 'Registration failed.'; return; }

      setSession(data.token, data.user);
      toast(`Welcome to ShopNest, ${data.user.name}!`, 'success');
      showPage('home');
    } catch {
      errEl.textContent = 'Network error. Is the server running?';
    }
  }

  function setSession(token, user) {
    state.token = token;
    state.user  = user;
    localStorage.setItem('sn_token', token);
    localStorage.setItem('sn_user', JSON.stringify(user));
    updateAuthUI();
  }

  function logout() {
    state.token = null;
    state.user  = null;
    state.cart  = [];
    localStorage.removeItem('sn_token');
    localStorage.removeItem('sn_user');
    localStorage.removeItem('sn_cart');
    updateAuthUI();
    updateCartCount();
    toast('Signed out successfully.');
    showPage('home');
  }

  function updateAuthUI() {
    const btn = document.getElementById('authNavBtn');
    if (state.user) {
      btn.textContent = state.user.name.split(' ')[0];
      btn.onclick = () => {
        if (confirm(`Signed in as ${state.user.name}.\nClick OK to sign out.`)) logout();
      };
    } else {
      btn.textContent = 'Sign In';
      btn.onclick = () => showPage('auth');
    }
  }

  function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach((t, i) => {
      t.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
    });
    document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
    document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  }

  // ── Filters ────────────────────────────────────────────
  function renderCategoryFilters() {
    const container = document.getElementById('categoryFilters');
    const categories = ['All', ...new Set(state.products.map(p => p.category))];
    container.innerHTML = categories.map(cat => `
      <button class="filter-chip${cat === state.currentCategory ? ' active' : ''}"
              onclick="App.setCategory('${cat}')">${cat}</button>`).join('');
  }

  function setCategory(cat) {
    state.currentCategory = cat;
    renderCategoryFilters();
    renderProducts();
  }

  function filterByCategory(cat) {
    state.currentCategory = cat;
    showPage('products');
  }

  function applySort(sort) {
    state.currentSort = sort;
    renderProducts();
  }

  function handleSearch(query) {
    state.searchQuery = query;
    if (document.getElementById('page-products').classList.contains('active')) {
      renderProducts();
    }
  }

  function scrollToCategories() {
    document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
  }

  // ── Helpers ────────────────────────────────────────────
  function authFetch(url, method = 'GET', body = null) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.token}` }
    };
    if (body) opts.body = JSON.stringify(body);
    return fetch(url, opts);
  }

  function starIcons(rating) {
    const full  = Math.floor(rating);
    const empty = 5 - full;
    return '★'.repeat(full) + '☆'.repeat(empty);
  }

  let toastTimer;
  function toast(msg, type = '') {
    const el = document.getElementById('toast');
    el.textContent  = msg;
    el.className    = `toast${type ? ' ' + type : ''} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }

  // ── Public API ─────────────────────────────────────────
  return {
    init, showPage, showDetail,
    addToCart, updateCartQty, removeFromCart,
    placeOrder, filterByCategory, setCategory, applySort, handleSearch,
    login, register, switchAuthTab, scrollToCategories,
    changeQty, getQty,
    renderProducts, renderCart, renderOrders,
  };

})();

// Boot
document.addEventListener('DOMContentLoaded', App.init);