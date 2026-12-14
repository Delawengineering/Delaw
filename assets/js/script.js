/* =========================================================================
   DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES — Showcase Script v3.1
   Engineering Services | Carousel | Grid | Modal | Booking Cart
   ========================================================================= */

// ── Featured engineering services for hero carousel ───────
const KEDI_FEATURED_IDS = [
  'dl-rw-01','dl-rw-02','dl-el-01','dl-in-01',
  'dl-sl-01','dl-pm-01','dl-gn-01','dl-wm-01'
];

// ── Utility: format price ────────────────────────────────
const fmt = (n) => window.CurrencyManager ? window.CurrencyManager.format(n) : '₦' + Number(n).toLocaleString('en-NG');

// ── Cart (localStorage) ──────────────────────────────────
const getCart  = ()     => JSON.parse(localStorage.getItem('kedi_cart') || '[]');
const saveCart = (cart) => {
  localStorage.setItem('kedi_cart', JSON.stringify(cart));
  // Broadcast update for main site sync
  window.dispatchEvent(new Event('storage'));
};

const addToCart = (id, name, price, img) => {
  const cart = getCart();
  const ex   = cart.find(i => i.id === id);
  if (ex) {
    ex.quantity = (parseInt(ex.quantity) || 0) + 1;
  } else {
    cart.push({ id, name, price: Number(price), img: img || 'public/assets/aistudio/inverter__4__1f0b6220.jpg', quantity: 1 });
  }
  saveCart(cart);
  updateCartBadge();
  showToast(`✅ ${name} added to cart!`);
};

const updateCartBadge = () => {
  const total = getCart().reduce((s, i) => s + (parseInt(i.quantity) || 1), 0);
  document.querySelectorAll('#cart-count').forEach(el => el.textContent = total);
};

const showToast = (msg) => {
  const t = document.getElementById('cartToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2800);
};

// ── Wishlist ─────────────────────────────────────────────
const getWishlist  = ()  => JSON.parse(localStorage.getItem('kedi_wish') || '[]');
const toggleWish   = (id) => {
  const w = getWishlist();
  const idx = w.indexOf(id);
  if (idx > -1) w.splice(idx, 1); else w.push(id);
  localStorage.setItem('kedi_wish', JSON.stringify(w));
  return idx === -1; // true = added
};

// ═══════════════════════════════════════════════════════
// HERO CAROUSEL
// ═══════════════════════════════════════════════════════
const buildCarousel = () => {
  const list = document.getElementById('carouselList');
  const dots = document.getElementById('carouselDots');
  const catalog = Array.isArray(window.DELAW_PRODUCTS) ? window.DELAW_PRODUCTS : (Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : []);
  if (!list || !catalog.length) return;

  const featured = KEDI_FEATURED_IDS.map(id =>
    catalog.find(p => p.id === id)
  ).filter(Boolean);

  // Build items
  featured.forEach((p, i) => {
    const catName = p.cat || p.category || 'Engineering Service';
    const serviceType = p.dose || p.type || p.fabric || 'Workshop / On-Site';
    const turnaround = p.duration || p.turnaround || p.fit || 'Same-Day / Scheduled';
    const guarantee = p.efficacy || p.warranty || 'Tested QA';
    const item = document.createElement('div');
    item.className = 'item';
    item.dataset.product = p.id;
    item.innerHTML = `
      <img src="${p.img}" alt="${p.name}" loading="${i < 3 ? 'eager' : 'lazy'}" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
      <div class="introduce">
        <div class="title">DE LAW ENGINEERING</div>
        <div class="topic">${p.name.replace(' ', '<br>')}</div>
        <div class="des">${p.desc.substring(0, 130)}…</div>
        <button class="seeMore">VIEW SPEC &#8599;</button>
      </div>
      <div class="detail">
        <div class="title">${p.name.split(' ').slice(0,3).join(' ')}</div>
        <div class="des">${p.desc}</div>
        <div class="specifications">
          <div><p>Department</p><p>${catName}</p></div>
          <div><p>Service Type</p><p>${serviceType}</p></div>
          <div><p>Turnaround</p><p>${turnaround}</p></div>
          <div><p>Quality</p><p>${guarantee}</p></div>
          <div><p>Pricing</p><p>Quote via WhatsApp</p></div>
        </div>
        <div class="checkout">
          <button class="btn-add-cart" data-product="${p.id}" data-price="0" data-name="${p.name}" data-img="${p.img}">REQUEST QUOTE</button>
          <button class="btn-checkout" onclick="window.location='shop.html'">VIEW ALL</button>
        </div>
      </div>`;
    list.appendChild(item);

    // dot
    const dot = document.createElement('span');
    dot.className = 'dot' + (i === 1 ? ' active' : '');
    dot.onclick = () => goToSlide(i);
    dots.appendChild(dot);
  });

  // Bind carousel request-quote
  list.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.requestServiceQuote) {
        window.requestServiceQuote(btn.dataset.product);
      } else {
        addToCart(btn.dataset.product, btn.dataset.name, 0, btn.dataset.img);
      }
    });
  });
};

// Carousel logic
let carousel, listHTML;
const initCarousel = () => {
  carousel = document.querySelector('.carousel');
  listHTML = document.querySelector('.carousel .list');
  if (!carousel) return;

  const nextBtn = document.getElementById('next');
  const prevBtn = document.getElementById('prev');
  const backBtn = document.getElementById('back');
  if (nextBtn) nextBtn.onclick = () => showSlider('next');
  if (prevBtn) prevBtn.onclick = () => showSlider('prev');
  if (backBtn) backBtn.onclick  = () => {
    carousel.classList.remove('showDetail');
    carousel.querySelectorAll('.item:nth-child(2) img').forEach(img => img.style.animationPlayState = 'running');
  };

  // seeMore — delegate
  carousel.addEventListener('click', e => {
    if (e.target.classList.contains('seeMore')) {
      carousel.classList.remove('next','prev');
      carousel.classList.add('showDetail');
      carousel.querySelectorAll('.item:nth-child(2) img').forEach(img => img.style.animationPlayState = 'paused');
    }
  });

  // keyboard
  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showSlider('next');
    if (e.key === 'ArrowLeft')  showSlider('prev');
    if (e.key === 'Escape') carousel.classList.remove('showDetail');
  });

  // touch/swipe
  let tx = 0;
  carousel.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  carousel.addEventListener('touchend',   e => {
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) showSlider(dx < 0 ? 'next' : 'prev');
  });
};

let blockClick;
const showSlider = (type) => {
  const nextBtn = document.getElementById('next');
  const prevBtn = document.getElementById('prev');
  if (nextBtn) nextBtn.style.pointerEvents = 'none';
  if (prevBtn) prevBtn.style.pointerEvents = 'none';
  carousel.classList.remove('next','prev');

  const items = document.querySelectorAll('.carousel .list .item');
  if (type === 'next') { listHTML.appendChild(items[0]); carousel.classList.add('next'); }
  else                 { listHTML.prepend(items[items.length - 1]); carousel.classList.add('prev'); }

  updateDots();
  clearTimeout(blockClick);
  blockClick = setTimeout(() => {
    if (nextBtn) nextBtn.style.pointerEvents = 'auto';
    if (prevBtn) prevBtn.style.pointerEvents = 'auto';
  }, 2000);
};

const updateDots = () => {
  const dots = document.querySelectorAll('.dot');
  const items = document.querySelectorAll('.carousel .list .item');
  // active is always index 1 (the visible one)
  const activeId = items[1]?.dataset?.product;
  const fIdx = KEDI_FEATURED_IDS.indexOf(activeId);
  dots.forEach((d, i) => d.classList.toggle('active', i === fIdx));
};

const goToSlide = (target) => {
  const items = document.querySelectorAll('.carousel .list .item');
  const cur = Array.from(items).findIndex(el => el.dataset.product === KEDI_FEATURED_IDS[1]) || 1;
  const diff = target - cur;
  for (let i = 0; i < Math.abs(diff); i++) showSlider(diff > 0 ? 'next' : 'prev');
};

// ═══════════════════════════════════════════════════════
// PRODUCT GRID CATALOG
// ═══════════════════════════════════════════════════════
let activeFilter = 'all';
let searchQuery  = '';
let sortMode     = 'default';

const catLabels = {
  'motor-rewinding': 'Motor Rewinding',
  'electrical-installations': 'Electrical Wiring',
  'industrial-engineering': 'Industrial Panels',
  'solar-inverter-systems': 'Solar & Inverters',
  'water-pumps-motors': 'Water Pumps',
  'generator-servicing': 'Generators & AVR',
  'appliance-heating-repairs': 'Appliances & Heating',
  'washing-machine-service': 'Washing Machines'
};

const buildCard = (p) => {
  const wish = getWishlist().includes(p.id);
  const badgeText = p.badge || 'VERIFIED';
  const badgeCls = ['VIP','CORE','HOT','SOLAR'].includes(badgeText)
    ? `badge-${badgeText.toLowerCase()}` : '';
  const catName = p.cat || p.category || 'Engineering';
  const serviceType = p.dose || p.type || p.fabric || 'Certified Service';
  const turnaround = p.duration || p.turnaround || p.fit || 'Prompt Dispatch';
  const guarantee = p.efficacy || p.warranty || 'Tested QA';

  const card = document.createElement('div');
  card.className = 'prod-card wow fadeInUp';
  card.dataset.id  = p.id;
  card.dataset.cat = catName;
  card.innerHTML = `
    <span class="prod-badge ${badgeCls}">${badgeText}</span>
    <button class="prod-wish ${wish ? 'wished' : ''}" data-id="${p.id}" title="Save Service">
      ${wish ? '❤️' : '🤍'}
    </button>
    <div class="prod-img-wrap">
      <img src="${p.img}" alt="${p.name}" loading="lazy"
           onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
    </div>
    <div class="prod-body">
      <p class="prod-cat">${catLabels[catName] || catName}</p>
      <h3 class="prod-name">${p.name}</h3>
      <p class="prod-desc">${p.desc}</p>
      <span class="prod-efficacy">✓ ${guarantee} · ${serviceType}</span>
      <div class="prod-footer">
        <div class="prod-price">
          Quote via WhatsApp
          <small>${turnaround}</small>
        </div>
        <button class="prod-add-btn"
          data-id="${p.id}" data-name="${p.name}"
          data-price="0" data-img="${p.img}">
          Request Quote
        </button>
      </div>
    </div>`;

  // Open modal on card click (not buttons)
  card.addEventListener('click', e => {
    if (e.target.classList.contains('prod-add-btn') ||
        e.target.classList.contains('prod-wish')) return;
    openModal(p);
  });

  // Request Quote
  card.querySelector('.prod-add-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
      window.DelawQuoteEngine.openQuoteModal(p);
    } else if (window.requestServiceQuote) {
      window.requestServiceQuote(p);
    } else {
      addToCart(btn.dataset.id, btn.dataset.name, 0, btn.dataset.img);
    }
  });

  // Wishlist
  card.querySelector('.prod-wish').addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    const added = toggleWish(btn.dataset.id);
    btn.textContent = added ? '❤️' : '🤍';
    btn.classList.toggle('wished', added);
    showToast(added ? `❤️ ${p.name} wishlisted!` : `💔 Removed from wishlist`);
  });

  return card;
};

const renderGrid = () => {
  const grid  = document.getElementById('productGrid');
  const empty = document.getElementById('emptyState');
  const count = document.getElementById('productCount');
  if (!grid) return;

  let prods = [...(window.DELAW_PRODUCTS || window.KEDI_PRODUCTS || [])];

  // filter
  if (activeFilter !== 'all') prods = prods.filter(p => (p.cat || p.category) === activeFilter);

  // search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    prods = prods.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.desc.toLowerCase().includes(q) ||
      (p.cat || p.category || '').toLowerCase().includes(q)
    );
  }

  // sort
  if (sortMode === 'price-asc')  prods.sort((a,b) => a.price - b.price);
  if (sortMode === 'price-desc') prods.sort((a,b) => b.price - a.price);
  if (sortMode === 'name')       prods.sort((a,b) => a.name.localeCompare(b.name));

  grid.innerHTML = '';
  if (count) count.textContent = prods.length;

  if (prods.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';
  prods.forEach(p => grid.appendChild(buildCard(p)));
};

window.resetFilters = () => {
  activeFilter = 'all';
  searchQuery  = '';
  sortMode     = 'default';
  document.getElementById('catalogSearch').value = '';
  document.getElementById('catalogSort').value   = 'default';
  document.querySelectorAll('.pill').forEach(p => p.classList.toggle('active', p.dataset.cat === 'all'));
  renderGrid();
};

// Filter pill events
const initFilters = () => {
  document.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.cat;
      document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderGrid();
    });
  });

  const search = document.getElementById('catalogSearch');
  if (search) search.addEventListener('input', () => {
    searchQuery = search.value.trim();
    renderGrid();
  });

  const sort = document.getElementById('catalogSort');
  if (sort) sort.addEventListener('change', () => {
    sortMode = sort.value;
    renderGrid();
  });
};

// ═══════════════════════════════════════════════════════
// PRODUCT MODAL
// ═══════════════════════════════════════════════════════
const openModal = (p) => {
  const modalPrice = document.getElementById('modalPrice');
  modalPrice.textContent = 'Quote via WhatsApp (08167404788)';
  modalPrice.removeAttribute('data-base-price');
  
  const catName = p.cat || p.category || 'Engineering';
  const serviceType = p.dose || p.type || p.fabric || 'Workshop / On-Site';
  const turnaround = p.duration || p.turnaround || p.fit || 'Same-Day / Scheduled';
  const guarantee = p.efficacy || p.warranty || 'Tested QA';

  document.getElementById('modalImg').src       = p.img;
  document.getElementById('modalImg').alt       = p.name;
  document.getElementById('modalBadge').textContent = p.badge || 'VERIFIED';
  document.getElementById('modalName').textContent  = p.name;
  document.getElementById('modalDesc').textContent  = p.desc;

  const specs = document.getElementById('modalSpecs');
  specs.innerHTML = [
    ['Department', catLabels[catName] || catName],
    ['Service Type', serviceType],
    ['Turnaround', turnaround],
    ['Quality Assurance', guarantee],
    ['Pricing', 'Live Quote via WhatsApp'],
    ['Workshop', 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A'],
  ].map(([k,v]) => `
    <div class="modal-spec-item">
      <p>${k}</p><p>${v}</p>
    </div>`).join('');

  // Quote Request
  const cartBtn = document.getElementById('modalAddCart');
  cartBtn.textContent = 'REQUEST WHATSAPP QUOTE';
  cartBtn.onclick = () => {
    closeModal();
    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
      window.DelawQuoteEngine.openQuoteModal(p);
    } else if (window.requestServiceQuote) {
      window.requestServiceQuote(p);
    } else {
      addToCart(p.id, p.name, 0, p.img);
    }
  };

  // WhatsApp (anchor click avoids window.open)
  document.getElementById('modalWA').onclick = () => {
    const msg = `Hello DE LAW Electrical & Rewinding! Please send me a live quote for: *${p.name}*.`;
    const a = document.createElement('a');
    a.href = `https://wa.me/2348167404788?text=${encodeURIComponent(msg)}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  document.getElementById('modalOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
};

const closeModal = () => {
  document.getElementById('modalOverlay').classList.remove('open');
  document.body.style.overflow = '';
};

// ═══════════════════════════════════════════════════════
// MOBILE NAV
// ═══════════════════════════════════════════════════════
const initMobileNav = () => {
  const btn   = document.getElementById('mobileMenuBtn');
  const nav   = document.getElementById('mobileNav');
  const close = document.getElementById('mobileNavClose');
  if (btn)   btn.addEventListener('click',   () => nav.classList.add('open'));
  if (close) close.addEventListener('click', () => nav.classList.remove('open'));
  if (nav)   nav.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => nav.classList.remove('open'))
  );
};

// ═══════════════════════════════════════════════════════
// AUTO-SLIDE CAROUSEL (every 5s)
// ═══════════════════════════════════════════════════════
let autoSlide;
const startAutoSlide = () => {
  stopAutoSlide();
  autoSlide = setInterval(() => {
    if (!document.querySelector('.carousel.showDetail')) showSlider('next');
  }, 5000);
};
const stopAutoSlide  = () => clearInterval(autoSlide);

// ═══════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  buildCarousel();
  initCarousel();
  renderGrid();
  initFilters();
  initMobileNav();
  updateCartBadge();
  startAutoSlide();

  // Modal close events
  document.getElementById('modalClose')?.addEventListener('click', closeModal);
  document.getElementById('modalOverlay')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  // Pause auto-slide on hover
  const car = document.querySelector('.carousel');
  if (car) {
    car.addEventListener('mouseenter', stopAutoSlide);
    car.addEventListener('mouseleave', startAutoSlide);
  }
});