/* ===========================================================================
   SHARED APP JS — runs on every page
   Handles: search bar (functional), category dropdown navigation,
            favorites (wishlist) with localStorage, syncing favorites to cart.
   =========================================================================== */
(function () {
  'use strict';

  /* ---------- LocalStorage helpers ---------- */
  function getFavs() {
    try { return JSON.parse(localStorage.getItem('favorites') || '[]'); }
    catch (e) { return []; }
  }
  function setFavs(list) {
    localStorage.setItem('favorites', JSON.stringify(list));
  }
  function isFav(id) { return getFavs().some(function (f) { return f.id === id; }); }

  function addFav(item) {
    var favs = getFavs();
    if (!favs.some(function (f) { return f.id === item.id; })) {
      favs.push(item); setFavs(favs);
    }
  }
  function removeFav(id) {
    setFavs(getFavs().filter(function (f) { return f.id !== id; }));
  }

  /* ---------- Categories used by search bar ---------- */
  var CATEGORIES = [
    'All category', 'Mobile accessory', 'Electronics', 'Smartphones',
    'Modern tech', 'Home interiors', 'Clothes and wear',
    'Sports and outdoor', 'Animal and pets', 'Machinery tools',
    'Automobiles', 'Computer and tech'
  ];

  /* ---------- 1. Wire up search bar ---------- */
  function initSearch() {
    document.querySelectorAll('.category-dropdown').forEach(function (sel) {
      // refill dropdown with our categories
      sel.innerHTML = CATEGORIES.map(function (c) {
        return '<option value="' + c + '">' + c + '</option>';
      }).join('');

      // when user picks a category → jump to listview filtered
      sel.addEventListener('change', function () {
        if (sel.value && sel.value !== 'All category') {
          window.location.href = 'listview.html?category=' +
            encodeURIComponent(sel.value);
        }
      });
    });

    document.querySelectorAll('.search-container').forEach(function (box) {
      var input = box.querySelector('input[type="text"]');
      var btn   = box.querySelector('.search-btn');
      var sel   = box.querySelector('.category-dropdown');

      function go() {
        var params = new URLSearchParams();
        if (input && input.value.trim()) params.set('q', input.value.trim());
        if (sel && sel.value && sel.value !== 'All category')
          params.set('category', sel.value);
        var url = 'listview.html';
        if (params.toString()) url += '?' + params.toString();
        window.location.href = url;
      }

      if (btn)   btn.addEventListener('click', go);
      if (input) input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); go(); }
      });
    });
  }

  /* ---------- 2. Listview: filter by URL params + favorites ---------- */
  function initListview() {
    var cards = document.querySelectorAll('.list-card');
    if (!cards.length) return;

    // Give each card a stable ID based on its title
    cards.forEach(function (card, idx) {
      var titleEl = card.querySelector('.title');
      var name = titleEl ? titleEl.textContent.trim() : ('Product ' + idx);
      card.dataset.id   = 'p' + idx;
      card.dataset.name = name;
    });

    /* --- Filter via URL params --- */
    var p = new URLSearchParams(window.location.search);
    var q   = (p.get('q') || '').toLowerCase();
    var cat = p.get('category') || '';

    if (q || cat) {
      // Show a small notice banner above the list
      var wrap = document.querySelector('.product-list-wrapper');
      if (wrap) {
        var banner = document.createElement('div');
        banner.style.cssText =
          'background:#E7F0FF;border:1px solid #0D6EFD;color:#0D6EFD;' +
          'padding:10px 14px;border-radius:6px;margin-bottom:14px;font-size:14px;';
        banner.innerHTML = 'Showing results' +
          (q ? ' for "<b>' + q + '</b>"' : '') +
          (cat ? ' in <b>' + cat + '</b>' : '') +
          ' — <a href="listview.html" style="color:#0D6EFD;text-decoration:underline;">Clear</a>';
        wrap.parentNode.insertBefore(banner, wrap);
      }

      // Filter cards by title text
      cards.forEach(function (card) {
        var name = card.dataset.name.toLowerCase();
        var match = (!q || name.indexOf(q) !== -1);
        card.style.display = match ? '' : 'none';
      });
    }

    /* --- Favorite (heart) buttons --- */
    cards.forEach(function (card) {
      var btn   = card.querySelector('.fav-btn');
      if (!btn) return;
      var icon  = btn.querySelector('i');
      var img   = card.querySelector('img');
      var price = card.querySelector('.price-row');
      var item  = {
        id: card.dataset.id,
        name: card.dataset.name,
        img:  img ? img.getAttribute('src') : '',
        price: price ? (price.childNodes[0].nodeValue || '').trim() : '$0.00'
      };

      function paint() {
        if (isFav(item.id)) {
          icon.classList.remove('far'); icon.classList.add('fas');
          btn.style.color = '#E53935';
        } else {
          icon.classList.remove('fas'); icon.classList.add('far');
          btn.style.color = '';
        }
      }
      paint();

      btn.addEventListener('click', function (e) {
        e.preventDefault();
        if (isFav(item.id)) { removeFav(item.id); }
        else { addFav(item); }
        paint();
      });
    });
  }

  /* ---------- 3. Cart page: render favorites in "Saved for later" ---------- */
  function initCartFavorites() {
    var grid = document.getElementById('saved-grid');
    if (!grid) return;

    function render() {
      var favs = getFavs();
      if (!favs.length) {
        grid.innerHTML =
          '<p style="color:#8B96A5;font-size:14px;grid-column:1/-1;">' +
          'No favorites yet. Tap the heart on any product in the list view ' +
          'to save it here.</p>';
        return;
      }
      grid.innerHTML = favs.map(function (f) {
        var priceNum = parseFloat(String(f.price).replace(/[^0-9.]/g, '')) || 0;
        return '' +
          '<div class="saved-card" data-fav-id="' + f.id + '">' +
            '<div class="saved-img-box">' +
              '<img src="' + f.img + '" alt="' + f.name + '">' +
            '</div>' +
            '<div class="saved-card-body">' +
              '<div class="saved-price">$' + priceNum.toFixed(2) + '</div>' +
              '<div class="saved-name">' + f.name + '</div>' +
              '<button class="btn-move-cart" type="button">' +
                '<i class="fas fa-shopping-cart"></i> Move to cart</button>' +
            '</div>' +
          '</div>';
      }).join('');
    }
    render();

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-move-cart');
      if (!btn) return;
      var card  = btn.closest('.saved-card');
      var id    = card.getAttribute('data-fav-id');
      var fav   = getFavs().find(function (f) { return f.id === id; });
      if (!fav) return;

      var priceNum = parseFloat(String(fav.price).replace(/[^0-9.]/g, '')) || 0;

      // Append a new cart-item row to the cart panel
      var panel = document.querySelector('.cart-panel');
      var footer = panel ? panel.querySelector('.cart-footer') : null;
      if (panel) {
        var row = document.createElement('div');
        row.className = 'cart-item';
        row.dataset.id = id;
        row.dataset.price = priceNum.toFixed(2);
        row.innerHTML =
          '<img class="cart-img" src="' + fav.img + '" alt="' + fav.name + '">' +
          '<div class="cart-item-info">' +
            '<div class="cart-item-title">' + fav.name + '</div>' +
            '<div class="cart-item-meta">From your wishlist</div>' +
            '<div class="cart-item-seller">Seller: Brand Store</div>' +
            '<div class="cart-item-actions">' +
              '<button class="btn-remove" type="button">Remove</button>' +
              '<button class="btn-save" type="button">Save for later</button>' +
            '</div>' +
          '</div>' +
          '<div class="cart-item-right">' +
            '<div class="cart-item-price">$' + priceNum.toFixed(2) + '</div>' +
            '<div class="qty-select">Qty: ' +
              '<select><option selected>1</option><option>2</option>' +
              '<option>3</option><option>4</option><option>5</option></select>' +
            '</div>' +
          '</div>';
        if (footer) panel.insertBefore(row, footer);
        else panel.appendChild(row);

        // Wire the new row's buttons to cart.js handlers (global functions)
        var rm = row.querySelector('.btn-remove');
        if (rm) rm.addEventListener('click', function () {
          if (typeof window.removeItem === 'function') window.removeItem(rm);
        });
        var sv = row.querySelector('.btn-save');
        if (sv) sv.addEventListener('click', function () {
          if (typeof window.saveForLater === 'function') window.saveForLater(sv);
        });
        var qs = row.querySelector('select');
        if (qs) qs.addEventListener('change', function () {
          if (typeof window.updateTotals === 'function') window.updateTotals();
        });
      }

      // Remove from favorites & re-render
      removeFav(id);
      render();
      if (typeof window.updateTotals === 'function') window.updateTotals();
    });
  }

  /* ---------- bootstrap ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    initSearch();
    initListview();
    initCartFavorites();
  });
})();
