(function(){
  'use strict';

  var STORAGE = {
    USERS: 'lcf_users',
    SESSION: 'lcf_session'
  };

  var COUPONS = {
    PILIPINO10: { type: 'percent', value: 10 }
  };

  var PRODUCTS = [
    {
      id: 'sinigang',
      name: 'Sinigang',
      price: 185,
      image: '../public/sinigang.png',
      description: 'A classic Filipino sour soup with pork, fresh vegetables, and tamarind broth — a beloved home-cooked favorite.'
    },
    {
      id: 'bulalo',
      name: 'Bulalo',
      price: 220,
      image: '../public/bulalo.png',
      description: 'Slow-cooked beef shank and bone marrow soup with a rich, deeply flavorful broth. Perfect for any occasion.'
    },
    {
      id: 'karekare',
      name: 'Kare-Kare',
      price: 195,
      image: '../public/karekare.png',
      description: 'A special Filipino stew in thick peanut sauce with tender meat and vegetables, served with shrimp paste.'
    },
    {
      id: 'karekare-lechonkawali',
      name: 'Kare-Kare & Lechon Kawali',
      price: 250,
      image: '../public/karekare&lechonkawali.png',
      description: 'A power combo of creamy kare-kare paired with crispy lechon kawali for the ultimate Filipino feast.'
    },
    {
      id: 'dinuguan',
      name: 'Dinuguan',
      price: 155,
      image: '../public/dinuguan.png',
      description: 'A savory Filipino classic made from pork blood, chili, and spices — bold, rich, and uniquely delicious.'
    },
    {
      id: 'porksisig',
      name: 'Pork Sisig',
      price: 165,
      image: '../public/porksisig.png',
      description: 'Chopped pork, onions, and chili served sizzling on a cast iron plate — a Filipino crowd-pleaser.'
    },
    {
      id: 'halohalo',
      name: 'Halo-Halo',
      price: 95,
      image: '../public/halohalo.png',
      description: 'A colorful Filipino dessert with assorted sweets, fruits, sago, and crushed ice — fun and refreshing.'
    },
    {
      id: 'bukopandan',
      name: 'Buko Pandan',
      price: 85,
      image: '../public/bukopandan.png',
      description: 'A refreshing Filipino dessert salad with young coconut strips, pandan gelatin, and sweet cream.'
    },
    {
      id: 'bukojuice',
      name: 'Buko Juice',
      price: 55,
      image: '../public/bukojuice.png',
      description: 'A natural drink from fresh young coconut — cool, refreshing, and packed with natural goodness.'
    },
    {
      id: 'matcha',
      name: 'Matcha Latte',
      price: 110,
      image: '../public/matcha.png',
      description: 'Vibrant matcha blended with creamy milk for a smooth, earthy, and delightful drink.'
    },
    {
      id: 'nestea',
      name: 'Nestea Iced Tea',
      price: 45,
      image: '../public/nestea.png',
      description: 'A chilled iced tea that refreshes and cools you down — great with any meal.'
    },
    {
      id: 'redtea',
      name: 'Red Tea',
      price: 65,
      image: '../public/redtea.png',
      description: 'A delicious red tea with a unique, distinct flavor and an inviting ruby color.'
    }
  ];

  function qs(sel, root){ return (root || document).querySelector(sel); }
  function qsa(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function readJson(key, fallback){
    try{
      var raw = localStorage.getItem(key);
      if(!raw) return fallback;
      return JSON.parse(raw);
    }catch(e){ return fallback; }
  }

  function writeJson(key, value){ localStorage.setItem(key, JSON.stringify(value)); }

  function safeText(str){ return String(str || '').replace(/[<>]/g, ''); }

  function markInvalid(el){ if(el && el.classList) el.classList.add('invalid'); }
  function clearInvalid(el){ if(el && el.classList) el.classList.remove('invalid'); }

  function wireInvalidClear(root){
    qsa('input, textarea', root || document).forEach(function(el){
      el.addEventListener('input', function(){ clearInvalid(el); });
      el.addEventListener('blur', function(){ if(String(el.value||'').trim()) clearInvalid(el); });
    });
  }

  function ensureToastWrap(){
    var wrap = qs('#toastWrap');
    if(wrap) return wrap;
    wrap = document.createElement('div');
    wrap.id = 'toastWrap';
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
    return wrap;
  }

  function notify(type, title, message){
    var wrap = ensureToastWrap();
    var t = document.createElement('div');
    var safeType = (type === 'success' || type === 'error' || type === 'info') ? type : 'info';
    t.className = 'toast ' + safeType;
    t.innerHTML =
      '<div class="dot" aria-hidden="true"></div>' +
      '<div>' +
        '<p class="title">' + safeText(title || 'Notice') + '</p>' +
        '<p class="msg">' + safeText(message || '') + '</p>' +
      '</div>' +
      '<div class="x"><button class="btn" type="button" aria-label="Close">✕</button></div>';
    wrap.appendChild(t);
    var btn = t.querySelector('button');
    if(btn) btn.addEventListener('click', function(){ if(t && t.parentNode) t.parentNode.removeChild(t); });
    window.requestAnimationFrame(function(){ t.classList.add('show'); });
    window.setTimeout(function(){
      if(!t || !t.parentNode) return;
      t.classList.remove('show');
      window.setTimeout(function(){ if(t && t.parentNode) t.parentNode.removeChild(t); }, 220);
    }, 3200);
  }

  function money(n){ return '₱' + Number(n || 0).toFixed(2); }

  function getUsers(){
    var u = readJson(STORAGE.USERS, []);
    return Array.isArray(u) ? u : [];
  }
  function setUsers(u){ writeJson(STORAGE.USERS, u); }
  function getSession(){ return readJson(STORAGE.SESSION, null); }
  function setSession(s){
    if(!s){ localStorage.removeItem(STORAGE.SESSION); return; }
    writeJson(STORAGE.SESSION, s);
  }

  function getCurrentUserEmail(){
    var s = getSession();
    return (s && s.email) ? String(s.email) : null;
  }

  function requireLogin(actionLabel){
    if(getCurrentUserEmail()) return true;
    notify('info', 'Login Required', 'Please login first to ' + (actionLabel || 'continue') + '.');
    openLoginModal();
    return false;
  }

  function cartKey(email){ return 'lcf_cart_' + email; }
  function ordersKey(email){ return 'lcf_orders_' + email; }

  function getCart(email){
    var c = readJson(cartKey(email), { items: [] });
    return (!c || !Array.isArray(c.items)) ? { items: [] } : c;
  }
  function setCart(email, cart){ writeJson(cartKey(email), cart); }

  function addToCart(productId, qty){
    var email = getCurrentUserEmail();
    if(!requireLogin('add to cart')) return;
    var product = getProduct(productId);
    if(!product){ notify('error', 'Not Found', 'Product not found.'); return; }
    var n = Math.max(1, Math.min(99, Number(qty) || 1));
    if(!Number.isFinite(n)) n = 1;
    var cart = getCart(email);
    var existing = cart.items.find(function(it){ return it.productId === productId; });
    if(existing){
      existing.qty = Math.min(99, (Number(existing.qty) || 0) + n);
    }else{
      cart.items.push({ productId: productId, qty: n });
    }
    setCart(email, cart);
    updateCartBadge();
    notify('success', 'Added to Cart', product.name + ' was added to your cart.');
  }

  function removeFromCart(productId){
    var email = getCurrentUserEmail();
    if(!email) return;
    var cart = getCart(email);
    cart.items = cart.items.filter(function(it){ return it.productId !== productId; });
    setCart(email, cart);
    updateCartBadge();
  }

  function setCartQty(productId, qty){
    var email = getCurrentUserEmail();
    if(!email) return;
    var cart = getCart(email);
    var it = cart.items.find(function(x){ return x.productId === productId; });
    if(!it) return;
    var n = Number(qty);
    if(!Number.isFinite(n) || n < 1) n = 1;
    if(n > 99) n = 99;
    it.qty = n;
    setCart(email, cart);
    updateCartBadge();
  }

  function getProduct(id){ return PRODUCTS.find(function(p){ return p.id === id; }) || null; }

  function getCartCount(){
    var email = getCurrentUserEmail();
    if(!email) return 0;
    return getCart(email).items.reduce(function(sum, it){ return sum + (Number(it.qty) || 0); }, 0);
  }

  function updateCartBadge(){
    var badge = qs('[data-cart-badge]');
    if(!badge) return;
    var count = getCartCount();
    badge.textContent = String(count);
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  function renderProductCards(target, products){
    if(!target) return;
    target.innerHTML = products.map(function(p){
      return (
        '<article class="card">' +
          '<div class="card-img">' +
            '<img src="' + safeText(p.image) + '" alt="' + safeText(p.name) + '" loading="lazy">' +
          '</div>' +
          '<div class="card-body">' +
            '<div class="card-title">' +
              '<h3>' + safeText(p.name) + '</h3>' +
              '<div class="price">' + money(p.price) + '</div>' +
            '</div>' +
            '<p class="desc">' + safeText(p.description) + '</p>' +
            '<div class="card-actions">' +
              '<a class="btn" href="product.html?id=' + encodeURIComponent(p.id) + '">View</a>' +
              '<button class="btn btn-primary" data-add-to-cart="' + safeText(p.id) + '">Add to Cart</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');
    qsa('[data-add-to-cart]', target).forEach(function(btn){
      btn.addEventListener('click', function(){ addToCart(btn.getAttribute('data-add-to-cart'), 1); });
    });
  }

  function page(){ return document.body ? document.body.getAttribute('data-page') : ''; }

  function openLoginModal(){
    var overlay = qs('#loginOverlay');
    if(!overlay) return;
    overlay.classList.add('show');
    var email = qs('#loginEmail');
    if(email) email.focus();
  }

  function closeLoginModal(){
    var overlay = qs('#loginOverlay');
    if(!overlay || !overlay.classList.contains('show')) return;
    overlay.classList.add('hide');
    overlay.addEventListener('animationend', function handler(){
      overlay.classList.remove('show', 'hide');
      overlay.removeEventListener('animationend', handler);
    });
  }

  function setAuthUI(){
    var email = getCurrentUserEmail();
    var loginBtn = qs('[data-open-login]');
    var logoutBtn = qs('[data-logout]');
    var hi = qs('[data-user-greeting]');
    if(hi) hi.textContent = email ? ('Hi, ' + email) : 'Guest';
    if(loginBtn) loginBtn.style.display = email ? 'none' : 'inline-flex';
    if(logoutBtn) logoutBtn.style.display = email ? 'inline-flex' : 'none';
    updateCartBadge();
  }

  function login(email, password){
    var e = String(email || '').trim().toLowerCase();
    var p = String(password || '');
    var emailEl = qs('#loginEmail');
    var passEl = qs('#loginPassword');
    if(!e || !p){
      if(!e) markInvalid(emailEl);
      if(!p) markInvalid(passEl);
      notify('error', 'Missing Fields', 'Please fill in all login fields.');
      return false;
    }
    var found = getUsers().find(function(u){ return u.email === e; });
    if(!found || found.password !== p){
      markInvalid(emailEl);
      markInvalid(passEl);
      notify('error', 'Login Failed', 'Invalid email or password.');
      return false;
    }
    setSession({ email: e, createdAt: Date.now() });
    notify('success', 'Welcome Back!', 'Login successful.');
    closeLoginModal();
    setAuthUI();
    return true;
  }

  function logout(){
    setSession(null);
    notify('success', 'Logged Out', 'You have been logged out.');
    setAuthUI();
  }

  function registerAccount(form){
    var email = String(form.email.value || '').trim().toLowerCase();
    var name = String(form.name.value || '').trim();
    var password = String(form.password.value || '');
    var confirm = String(form.confirm.value || '');
    clearInvalid(form.email); clearInvalid(form.name);
    clearInvalid(form.password); clearInvalid(form.confirm);
    if(!email || !name || !password || !confirm){
      if(!name) markInvalid(form.name);
      if(!email) markInvalid(form.email);
      if(!password) markInvalid(form.password);
      if(!confirm) markInvalid(form.confirm);
      notify('error', 'Missing Fields', 'Please fill in all fields.');
      return false;
    }
    if(!/^([^\s@]+)@([^\s@]+)\.([^\s@]+)$/.test(email)){
      markInvalid(form.email);
      notify('error', 'Invalid Email', 'Please enter a valid email address.');
      return false;
    }
    if(password.length < 6){
      markInvalid(form.password);
      notify('error', 'Weak Password', 'Password must be at least 6 characters.');
      return false;
    }
    if(password !== confirm){
      markInvalid(form.password); markInvalid(form.confirm);
      notify('error', 'Mismatch', 'Passwords do not match.');
      return false;
    }
    var users = getUsers();
    if(users.some(function(u){ return u.email === email; })){
      markInvalid(form.email);
      notify('error', 'Account Exists', 'An account with this email already exists.');
      return false;
    }
    users.push({ email: email, name: name, password: password, createdAt: Date.now() });
    setUsers(users);
    notify('success', 'Registered!', 'Registration successful. You can now login.');
    form.reset();
    window.location.href = 'index.html';
    return true;
  }

  function calcCartTotals(cart){
    var items = cart.items.map(function(it){
      var p = getProduct(it.productId);
      var qty = Math.max(1, Math.min(99, Number(it.qty) || 1));
      return { product: p, qty: qty, lineTotal: p ? p.price * qty : 0 };
    }).filter(function(x){ return !!x.product; });
    return { items: items, subtotal: items.reduce(function(s, x){ return s + x.lineTotal; }, 0) };
  }

  function renderCartPage(){
    var wrap = qs('#cartItems');
    var sum = qs('#cartSummary');
    if(!requireLogin('view your cart')) return;
    var email = getCurrentUserEmail();
    var totals = calcCartTotals(getCart(email));

    if(wrap){
      if(totals.items.length === 0){
        wrap.innerHTML =
          '<div class="panel lg">' +
            '<h3 class="panel-title">Your cart is empty</h3>' +
            '<p class="panel-subtitle">Add some items to continue.</p>' +
            '<div class="divider"></div>' +
            '<div class="actions">' +
              '<a class="btn btn-primary" href="shop.html">Browse Menu</a>' +
              '<a class="btn" href="index.html">Back to Home</a>' +
            '</div>' +
          '</div>';
      }else{
        wrap.innerHTML = '<div class="table">' + totals.items.map(function(x){
          return (
            '<div class="row" data-row="' + safeText(x.product.id) + '">' +
              '<img src="' + safeText(x.product.image) + '" alt="' + safeText(x.product.name) + '">' +
              '<div><h4>' + safeText(x.product.name) + '</h4><small>' + money(x.product.price) + ' each</small></div>' +
              '<div class="qty">' +
                '<button class="btn" data-dec="' + safeText(x.product.id) + '">−</button>' +
                '<div class="count" data-count="' + safeText(x.product.id) + '">' + x.qty + '</div>' +
                '<button class="btn" data-inc="' + safeText(x.product.id) + '">+</button>' +
                '<button class="btn btn-danger" data-remove="' + safeText(x.product.id) + '">Remove</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') + '</div>';
      }
    }

    if(sum){
      sum.innerHTML = (
        '<div class="panel lg">' +
          '<h3 class="panel-title">Cart Summary</h3>' +
          '<p class="panel-subtitle">Review totals before checkout.</p>' +
          '<div class="divider"></div>' +
          '<div class="muted">Subtotal: <strong>' + money(totals.subtotal) + '</strong></div>' +
          '<div style="height:10px"></div>' +
          '<div class="actions">' +
            '<a class="btn btn-primary" href="checkout.html">Proceed to Checkout</a>' +
            '<a class="btn" href="shop.html">Add More</a>' +
          '</div>' +
        '</div>'
      );
    }

    qsa('[data-inc]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var pid = btn.getAttribute('data-inc');
        var cart2 = getCart(email);
        var it = cart2.items.find(function(i){ return i.productId === pid; });
        if(!it) return;
        setCartQty(pid, (Number(it.qty)||1) + 1);
        renderCartPage();
      });
    });
    qsa('[data-dec]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var pid = btn.getAttribute('data-dec');
        var cart2 = getCart(email);
        var it = cart2.items.find(function(i){ return i.productId === pid; });
        if(!it) return;
        setCartQty(pid, (Number(it.qty)||1) - 1);
        renderCartPage();
      });
    });
    qsa('[data-remove]').forEach(function(btn){
      btn.addEventListener('click', function(){
        removeFromCart(btn.getAttribute('data-remove'));
        notify('info', 'Removed', 'Item removed from cart.');
        renderCartPage();
      });
    });
  }

  function computeDiscount(subtotal, code){
    var c = String(code || '').trim().toUpperCase();
    if(!c) return { code: '', discount: 0, valid: false };
    var rule = COUPONS[c];
    if(!rule) return { code: c, discount: 0, valid: false };
    var d = rule.type === 'percent' ? subtotal * (rule.value / 100) : 0;
    return { code: c, discount: Math.max(0, Math.min(subtotal, d)), valid: true };
  }

  function renderCheckoutPage(){
    if(!requireLogin('checkout')) return;
    var email = getCurrentUserEmail();
    var totals = calcCartTotals(getCart(email));
    var wrap = qs('#checkoutItems');
    var sum = qs('#checkoutSummary');

    if(totals.items.length === 0){
      if(wrap) wrap.innerHTML =
        '<div class="panel lg">' +
          '<h3 class="panel-title">Nothing to checkout</h3>' +
          '<p class="panel-subtitle">Your cart is empty.</p>' +
          '<div class="divider"></div>' +
          '<div class="actions">' +
            '<a class="btn btn-primary" href="shop.html">Browse Menu</a>' +
            '<a class="btn" href="cart.html">Back to Cart</a>' +
          '</div>' +
        '</div>';
      if(sum) sum.innerHTML = '';
      return;
    }

    if(wrap){
      wrap.innerHTML = '<div class="table">' + totals.items.map(function(x){
        return (
          '<div class="row">' +
            '<img src="' + safeText(x.product.image) + '" alt="' + safeText(x.product.name) + '">' +
            '<div><h4>' + safeText(x.product.name) + '</h4><small>' + x.qty + ' x ' + money(x.product.price) + '</small></div>' +
            '<div style="font-weight:900">' + money(x.lineTotal) + '</div>' +
          '</div>'
        );
      }).join('') + '</div>';
    }

    var codeInput = qs('#couponCode');
    var applied = readJson('lcf_coupon_applied', { code: '' });
    var discountInfo = computeDiscount(totals.subtotal, applied && applied.code ? applied.code : '');

    if(sum){
      var grand = Math.max(0, totals.subtotal - discountInfo.discount);
      sum.innerHTML = (
        '<div class="panel lg">' +
          '<h3 class="panel-title">Order Summary</h3>' +
          '<p class="panel-subtitle">Apply a coupon and place your order.</p>' +
          '<div class="divider"></div>' +
          '<div class="muted">Subtotal: <strong>' + money(totals.subtotal) + '</strong></div>' +
          '<div class="muted">Discount: <strong>' + money(discountInfo.discount) + '</strong></div>' +
          '<div class="divider"></div>' +
          '<div style="font-size:18px">Total: <strong>' + money(grand) + '</strong></div>' +
          '<div style="height:12px"></div>' +
          '<div class="actions">' +
            '<button class="btn" id="applyCouponBtn" type="button">Apply Coupon</button>' +
            '<button class="btn btn-primary" id="placeOrderBtn" type="button">Place Order</button>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="muted">Coupon: <strong>PILIPINO10</strong> (10% off)</div>' +
        '</div>'
      );

      var applyBtn = qs('#applyCouponBtn');
      if(applyBtn){
        applyBtn.addEventListener('click', function(){
          var code = codeInput ? codeInput.value : '';
          var info = computeDiscount(totals.subtotal, code);
          if(!code || !String(code).trim()){
            markInvalid(codeInput);
            notify('error', 'Coupon', 'Please enter a coupon code.');
            return;
          }
          if(!info.valid){
            markInvalid(codeInput);
            notify('error', 'Coupon', 'Invalid coupon code.');
            writeJson('lcf_coupon_applied', { code: '' });
            renderCheckoutPage();
            return;
          }
          clearInvalid(codeInput);
          notify('success', 'Coupon Applied', info.code + ' applied successfully.');
          writeJson('lcf_coupon_applied', { code: info.code });
          renderCheckoutPage();
        });
      }

      var placeBtn = qs('#placeOrderBtn');
      if(placeBtn){
        placeBtn.addEventListener('click', function(){
          var now = new Date();
          var applied2 = readJson('lcf_coupon_applied', { code: '' });
          var disc2 = computeDiscount(totals.subtotal, applied2 && applied2.code ? applied2.code : '');
          var grand2 = Math.max(0, totals.subtotal - disc2.discount);
          var orders = readJson(ordersKey(email), []);
          if(!Array.isArray(orders)) orders = [];
          orders.unshift({
            id: 'order_' + Date.now(),
            email: email,
            items: totals.items.map(function(x){
              return { productId: x.product.id, name: x.product.name, price: x.product.price, qty: x.qty, lineTotal: x.lineTotal };
            }),
            subtotal: totals.subtotal,
            coupon: disc2.valid ? disc2.code : '',
            discount: disc2.discount,
            total: grand2,
            createdAt: now.toISOString()
          });
          writeJson(ordersKey(email), orders);
          setCart(email, { items: [] });
          writeJson('lcf_coupon_applied', { code: '' });
          updateCartBadge();
          notify('success', 'Order Placed!', 'Your order was placed successfully. Thank you!');
          window.location.href = 'receipt.html';
        });
      }
    }

    if(codeInput) codeInput.value = discountInfo.code || '';
  }

  function renderReceiptPage(){
    if(!requireLogin('view receipts')) return;
    var email = getCurrentUserEmail();
    var summary = qs('#receiptSummary');
    var wrap = qs('#receiptList');
    if(!wrap) return;
    var orders = readJson(ordersKey(email), []);

    if(!Array.isArray(orders) || orders.length === 0){
      if(summary) summary.innerHTML = '';
      wrap.innerHTML =
        '<div class="panel lg">' +
          '<h3 class="panel-title">No orders yet</h3>' +
          '<p class="panel-subtitle">Place your first order to see receipts here.</p>' +
          '<div class="divider"></div>' +
          '<div class="actions">' +
            '<a class="btn btn-primary" href="shop.html">Start Shopping</a>' +
            '<a class="btn" href="index.html">Back to Home</a>' +
          '</div>' +
        '</div>';
      return;
    }

    var lastDate = '';
    try{ lastDate = new Date(orders[0].createdAt).toLocaleString(); }catch(e){ lastDate = String(orders[0].createdAt || ''); }

    if(summary){
      var totalSpent = orders.reduce(function(s, o){ return s + (Number(o.total) || 0); }, 0);
      summary.innerHTML =
        '<div class="panel lg">' +
          '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end">' +
            '<div>' +
              '<h3 class="panel-title" style="margin-bottom:2px">Receipts</h3>' +
              '<p class="panel-subtitle">' + safeText(email) + ' · Last order: ' + safeText(lastDate) + '</p>' +
            '</div>' +
            '<div style="text-align:right">' +
              '<div class="muted">Total orders: <strong>' + orders.length + '</strong></div>' +
              '<div class="muted">Total spent: <strong>' + money(totalSpent) + '</strong></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    wrap.innerHTML = orders.map(function(o){
      var date = '';
      try{ date = new Date(o.createdAt).toLocaleString(); }catch(e){ date = String(o.createdAt || ''); }
      var items = (o.items || []).map(function(it){
        var qty = Number(it.qty) || 0;
        var line = Number(it.lineTotal) || (Number(it.price) || 0) * qty;
        return (
          '<div class="receipt-line">' +
            '<div><div class="receipt-name">' + safeText(it.name) + '</div>' +
            '<div class="receipt-meta">' + qty + ' × ' + money(it.price) + '</div></div>' +
            '<div class="receipt-amt">' + money(line) + '</div>' +
          '</div>'
        );
      }).join('');
      return (
        '<details class="receipt-card" open>' +
          '<summary class="receipt-summary">' +
            '<div><div class="receipt-title">Order</div><div class="receipt-date">' + safeText(date) + '</div></div>' +
            '<div style="text-align:right">' +
              '<div class="receipt-total">' + money(o.total) + '</div>' +
              '<div class="receipt-pill">' + (o.items || []).length + ' item(s)</div>' +
            '</div>' +
          '</summary>' +
          '<div class="receipt-body"><div class="receipt-grid">' +
            '<div class="receipt-section"><div class="receipt-h">Items</div>' + items + '</div>' +
            '<div class="receipt-section"><div class="receipt-h">Totals</div>' +
              '<div class="receipt-kv"><span>Subtotal</span><strong>' + money(o.subtotal) + '</strong></div>' +
              '<div class="receipt-kv"><span>Coupon</span><strong>' + (o.coupon ? safeText(o.coupon) : '—') + '</strong></div>' +
              '<div class="receipt-kv"><span>Discount</span><strong>' + money(o.discount) + '</strong></div>' +
              '<div class="divider"></div>' +
              '<div class="receipt-kv big"><span>Total</span><strong>' + money(o.total) + '</strong></div>' +
            '</div>' +
          '</div></div>' +
        '</details>'
      );
    }).join('');
  }

  function renderProductPage(){
    var wrap = qs('#productDetails');
    if(!wrap) return;
    var id = new URLSearchParams(window.location.search).get('id') || '';
    var product = getProduct(id);
    if(!product){
      wrap.innerHTML = '<div class="panel"><strong>Product not found.</strong><div class="divider"></div><a class="btn" href="shop.html">Back to Menu</a></div>';
      return;
    }
    wrap.innerHTML = (
      '<div class="two-col">' +
        '<div class="panel">' +
          '<img class="product-media" src="' + safeText(product.image) + '" alt="' + safeText(product.name) + '" style="border-radius:16px;border:1px solid var(--border)">' +
        '</div>' +
        '<div class="panel">' +
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">' +
            '<div><h2 style="margin:0 0 6px">' + safeText(product.name) + '</h2>' +
            '<div class="muted">' + safeText(product.description) + '</div></div>' +
            '<div class="price" style="font-size:18px">' + money(product.price) + '</div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<div class="field"><label for="qtyInput">Quantity</label><input id="qtyInput" type="number" min="1" max="99" value="1"></div>' +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<button class="btn btn-primary" id="addToCartBtn">Add to Cart</button>' +
            '<a class="btn" href="shop.html">Back to Menu</a>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
    var btn = qs('#addToCartBtn');
    var qty = qs('#qtyInput');
    if(btn) btn.addEventListener('click', function(){ addToCart(product.id, qty ? qty.value : 1); });
  }

  function renderHomePage(){
    var grid = qs('#featuredGrid');
    if(grid) renderProductCards(grid, PRODUCTS.slice(0, 6));
  }

  function renderShopPage(){
    var grid = qs('#shopGrid');
    if(!grid) return;
    var q = qs('#shopSearch');
    function apply(){
      var term = q ? String(q.value || '').trim().toLowerCase() : '';
      renderProductCards(grid, PRODUCTS.filter(function(p){
        return !term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term);
      }));
    }
    if(q) q.addEventListener('input', apply);
    apply();
  }

  function wireHamburger(){
    var hamburger = qs('#hamburgerBtn');
    var navLinks = qs('.nav-links');
    if(!hamburger || !navLinks) return;

    hamburger.addEventListener('click', function(){
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('open');
    });

    qsa('a', navLinks).forEach(function(a){
      a.addEventListener('click', function(){
        hamburger.classList.remove('active');
        navLinks.classList.remove('open');
      });
    });

    document.addEventListener('click', function(e){
      if(!hamburger.contains(e.target) && !navLinks.contains(e.target)){
        hamburger.classList.remove('active');
        navLinks.classList.remove('open');
      }
    });
  }

  function wireNavbar(){
    var open = qs('[data-open-login]');
    if(open) open.addEventListener('click', openLoginModal);
    var logoutBtn = qs('[data-logout]');
    if(logoutBtn) logoutBtn.addEventListener('click', logout);
    var close = qs('[data-close-login]');
    if(close) close.addEventListener('click', closeLoginModal);
    var overlay = qs('#loginOverlay');
    if(overlay) overlay.addEventListener('click', function(e){ if(e.target === overlay) closeLoginModal(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeLoginModal(); });
    var form = qs('#loginForm');
    if(form){
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var email = qs('#loginEmail');
        var pass = qs('#loginPassword');
        login(email ? email.value : '', pass ? pass.value : '');
      });
    }
    wireInvalidClear(document);
    wireHamburger();
  }

  function wireRegister(){
    var form = qs('#registerForm');
    if(!form) return;
    wireInvalidClear(form);
    form.addEventListener('submit', function(e){ e.preventDefault(); registerAccount(form); });
  }

  function init(){
    wireNavbar();
    setAuthUI();
    var p = page();
    if(p === 'home') renderHomePage();
    if(p === 'shop') renderShopPage();
    if(p === 'product') renderProductPage();
    if(p === 'cart') renderCartPage();
    if(p === 'checkout') renderCheckoutPage();
    if(p === 'register') wireRegister();
    if(p === 'receipt') renderReceiptPage();
    qsa('[data-require-login-link]').forEach(function(a){
      a.addEventListener('click', function(e){
        if(!getCurrentUserEmail()){ e.preventDefault(); requireLogin('continue'); }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();