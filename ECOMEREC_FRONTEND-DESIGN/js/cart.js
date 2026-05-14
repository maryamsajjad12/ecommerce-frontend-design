(function () {
  'use strict';

  var TAX_RATE = 0.01; // ~1% — matches the original $14 / $1403.97 sample
  var coupons  = { SAVE10: 0.10, SAVE20: 0.20, FLAT60: 60 };
  var appliedCoupon = null;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function fmt(n)  { return '$' + Number(n).toFixed(2); }

  function showToast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id='toast';
      t.style.cssText='position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1C1C1C;color:#fff;padding:10px 18px;border-radius:6px;font-size:14px;z-index:9999;opacity:0;transition:opacity .25s;';
      document.body.appendChild(t);
    }
    t.textContent = msg; t.style.opacity = '1';
    clearTimeout(window.__toastT); window.__toastT = setTimeout(function(){ t.style.opacity='0'; }, 1800);
  }

  function updateTotals() {
    var subtotal = 0;
    $$('.cart-item').forEach(function (item) {
      var price = parseFloat(item.getAttribute('data-price')) || 0;
      var sel = item.querySelector('select');
      var qty = sel ? parseInt(sel.value, 10) || 1 : 1;
      var line = price * qty;
      subtotal += line;
      var pEl = item.querySelector('.cart-item-price');
      if (pEl) pEl.textContent = fmt(line);
    });

    var discount = 0;
    if (appliedCoupon) {
      var v = coupons[appliedCoupon];
      discount = v < 1 ? subtotal * v : v;
    }
    var tax = (subtotal - discount) * TAX_RATE;
    var total = subtotal - discount + tax;

    if ($('#subtotal')) $('#subtotal').textContent = fmt(subtotal);
    if ($('#discount')) $('#discount').textContent = '- ' + fmt(discount);
    if ($('#tax'))      $('#tax').textContent      = '+ ' + fmt(tax);
    if ($('#total'))    $('#total').textContent    = fmt(total);

    // Update header "My cart (n)" title
    var n = $$('.cart-item').length;
    var h = document.querySelector('.cart-title, h1, h2');
    if (h && /my cart/i.test(h.textContent)) h.textContent = 'My cart (' + n + ')';
  }

  window.updateTotals = updateTotals;

  window.removeItem = function (btn) {
    var item = btn.closest('.cart-item');
    if (!item) return;
    item.style.transition = 'opacity .2s'; item.style.opacity = '0';
    setTimeout(function () { item.remove(); updateTotals(); showToast('Item removed'); }, 180);
  };

  window.saveForLater = function (btn) {
    var item = btn.closest('.cart-item');
    if (!item) return;
    var title = (item.querySelector('.cart-item-title') || {}).textContent || 'Item';
    var img   = (item.querySelector('.cart-img') || {}).src || '';
    var price = parseFloat(item.getAttribute('data-price')) || 0;

    var grid = document.getElementById('saved-grid');
    if (grid) {
      var card = document.createElement('div');
      card.className = 'saved-card';
      card.innerHTML =
        '<div class="saved-img-box"><img src="' + img + '" alt=""></div>' +
        '<div class="saved-card-body">' +
        '  <div class="saved-price">' + fmt(price) + '</div>' +
        '  <div class="saved-name">' + title + '</div>' +
        '  <button class="btn-move-cart" onclick="moveToCart(this, \'' + title.replace(/\'/g,"\'") + '\', ' + price + ')">' +
        '    <i class="fas fa-shopping-cart"></i> Move to cart</button>' +
        '</div>';
      grid.appendChild(card);
    }
    item.remove();
    updateTotals();
    showToast('Saved for later');
  };

  window.removeAllItems = function () {
    if (!$$('.cart-item').length) return;
    if (!confirm('Remove all items from your cart?')) return;
    $$('.cart-item').forEach(function (i) { i.remove(); });
    updateTotals();
    showToast('Cart cleared');
  };

  window.applyCoupon = function () {
    var input = $('#coupon-input'); var msg = $('#coupon-msg');
    if (!input) return;
    var code = (input.value || '').trim().toUpperCase();
    if (!code) { msg.textContent = 'Enter a coupon code.'; msg.style.color = '#E53935'; return; }
    if (!coupons.hasOwnProperty(code)) {
      appliedCoupon = null;
      msg.textContent = 'Invalid coupon code.';
      msg.style.color = '#E53935';
    } else {
      appliedCoupon = code;
      msg.textContent = 'Coupon "' + code + '" applied!';
      msg.style.color = '#00B517';
    }
    updateTotals();
  };

  window.checkout = function () {
    if (!$$('.cart-item').length) { alert('Your cart is empty.'); return; }
    var total = ($('#total') || {}).textContent || '';
    showToast('Order placed! Total ' + total);
  };

  window.moveToCart = function (btn, name, price) {
    var card = btn.closest('.saved-card');
    var img  = card ? (card.querySelector('img') || {}).src || '' : '';
    var list = document.querySelector('.cart-items') ||
               (document.querySelector('.cart-item') && document.querySelector('.cart-item').parentNode);
    if (list) {
      var item = document.createElement('div');
      item.className = 'cart-item';
      item.setAttribute('data-price', price);
      item.innerHTML =
        '<img class="cart-img" src="' + img + '" alt="">' +
        '<div class="cart-item-info">' +
        '  <div class="cart-item-title">' + name + '</div>' +
        '  <div class="cart-item-meta">Moved from saved items</div>' +
        '  <div class="cart-item-actions">' +
        '    <button class="btn-remove" onclick="removeItem(this)">Remove</button>' +
        '    <button class="btn-save" onclick="saveForLater(this)">Save for later</button>' +
        '  </div>' +
        '</div>' +
        '<div class="cart-item-right">' +
        '  <div class="cart-item-price">' + fmt(price) + '</div>' +
        '  <div class="qty-select">Qty: <select onchange="updateTotals()">' +
        '    <option selected>1</option><option>2</option><option>3</option><option>4</option><option>5</option>' +
        '  </select></div>' +
        '</div>';
      // insert before the cart-footer if present
      var footer = list.querySelector('.cart-footer');
      if (footer) list.insertBefore(item, footer); else list.appendChild(item);
      item.querySelector('select').addEventListener('change', updateTotals);
    }
    if (card) card.remove();
    updateTotals();
    showToast(name + ' moved to cart');
  };

  window.showToast = showToast;

  // Wire up qty selects (the inline `onchange="updateTotals()"` already does this,
  // but rebind in case it was modified):
  $$('.cart-item select').forEach(function (s) { s.addEventListener('change', updateTotals); });

  updateTotals();
})();
(function () {
  'use strict';

  /* ---------- Header search bar (styled-only, per Week-3 spec) ---------- */
  document.querySelectorAll('.search-container, .search-wrapper, form').forEach(function (form) {
    var input = form.querySelector('input[type="text"], input:not([type])');
    var btn   = form.querySelector('.search-btn, button[type="submit"]');
    if (!input || !btn) return;
    function onSearch(e) {
      if (e) e.preventDefault();
      var q = (input.value || '').trim();
      if (!q) { input.focus(); input.placeholder = 'Please enter a search term'; return; }
      // Non-functional per spec — just give visual feedback.
      btn.textContent = 'Searching…';
      setTimeout(function () { btn.textContent = 'Search'; }, 700);
      console.log('[search] query =', q);
    }
    btn.addEventListener('click', onSearch);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') onSearch(e); });
  });

  /* ---------- Newsletter form validation ---------- */
  document.querySelectorAll('.newsletter-form, .newsletter-section').forEach(function (form) {
    var emailInput = form.querySelector('input[type="email"], input[type="text"]');
    var btn = form.querySelector('button');
    if (!emailInput || !btn) return;
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var v = (emailInput.value || '').trim();
      if (!EMAIL_RE.test(v)) {
        emailInput.style.borderColor = '#E53935';
        emailInput.focus();
        alert('Please enter a valid email address.');
        return;
      }
      emailInput.style.borderColor = '#00B517';
      btn.textContent = 'Subscribed ✓';
      btn.disabled = true;
      setTimeout(function(){ btn.textContent = 'Subscribe'; btn.disabled = false;
                              emailInput.value=''; emailInput.style.borderColor=''; }, 2000);
    });
  });

  /* ---------- Cart badge (count from localStorage) + nav cart link ---------- */
  function getCart() { try { return JSON.parse(localStorage.getItem('myCart')) || []; } catch(_) { return []; } }
  function cartCount() { return getCart().reduce(function(s,i){ return s + (i.quantity||1); }, 0); }
  document.querySelectorAll('a, .nav-icon-item, .icon-item').forEach(function (el) {
    var t = (el.textContent || '').toLowerCase();
    if (t.indexOf('my cart') !== -1 || t.indexOf('cart') !== -1) {
      if (el.tagName === 'A' && (!el.getAttribute('href') || el.getAttribute('href') === '#')) {
        el.setAttribute('href', 'web-cart.html');
      }
      var n = cartCount();
      if (n > 0 && !el.querySelector('.cart-count-badge')) {
        var b = document.createElement('span');
        b.className = 'cart-count-badge';
        b.textContent = n;
        b.style.cssText = 'background:#E53935;color:#fff;border-radius:999px;padding:1px 6px;font-size:11px;margin-left:4px;';
        el.appendChild(b);
      }
    }
  });
})();
