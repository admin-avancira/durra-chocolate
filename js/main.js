/* ============================================================
   Storefront behaviour: nav, hero slider, product grid, cart
   ============================================================ */
(function () {
  "use strict";

  /* ============================================================
     ONLINE ORDERS TOGGLE
     Set to true when you're ready to sell online — this restores
     the cart icon, "Add to cart" buttons, the cart drawer and
     checkout everywhere. Leave false for a browse-only catalog.
     ============================================================ */
  const ONLINE_ORDERS = false;
  if (!ONLINE_ORDERS) document.documentElement.classList.add("orders-off");

  const money = (n) =>
    n === 0 ? "Free" : "LE " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------- Mobile nav ---------- */
  const burger = document.querySelector(".burger");
  const nav = document.querySelector(".nav");
  if (burger && nav) {
    burger.addEventListener("click", () => nav.classList.toggle("open"));
    nav.addEventListener("click", (e) => {
      if (e.target.tagName === "A") nav.classList.remove("open");
    });
  }

  /* ---------- Hero slider ---------- */
  const slides = document.querySelector(".slides");
  if (slides) {
    const items = [...slides.querySelectorAll(".slide")];
    const dots = slides.querySelector(".dots");
    let i = 0;
    slides.classList.add("ready");
    items.forEach((s, idx) => (s.hidden = idx !== 0));
    if (dots && items.length > 1) {
      items.forEach((_, idx) => {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "Slide " + (idx + 1));
        if (idx === 0) b.classList.add("active");
        b.addEventListener("click", () => go(idx));
        dots.appendChild(b);
      });
    }
    function go(n) {
      items[i].hidden = true;
      dots && dots.children[i] && dots.children[i].classList.remove("active");
      i = (n + items.length) % items.length;
      items[i].hidden = false;
      dots && dots.children[i] && dots.children[i].classList.add("active");
    }
    if (items.length > 1) setInterval(() => go(i + 1), 6000);
  }

  /* ---------- Cart (localStorage) ---------- */
  const CART_KEY = "dc_cart";
  const load = () => {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || {}; }
    catch { return {}; }
  };
  const save = (c) => localStorage.setItem(CART_KEY, JSON.stringify(c));
  let cart = load();

  const byId = (id) => (window.PRODUCTS || []).find((p) => p.id === id);

  function addToCart(id) {
    cart[id] = (cart[id] || 0) + 1;
    save(cart);
    renderCart();
    const p = byId(id);
    toast((p ? p.title : "Item") + " added to cart");
    openDrawer();
  }
  function setQty(id, q) {
    if (q <= 0) delete cart[id];
    else cart[id] = q;
    save(cart);
    renderCart();
  }

  const drawer = document.querySelector(".drawer");
  const overlay = document.querySelector(".overlay");
  const openDrawer = () => { drawer && drawer.classList.add("open"); overlay && overlay.classList.add("open"); };
  const closeDrawer = () => { drawer && drawer.classList.remove("open"); overlay && overlay.classList.remove("open"); };

  document.querySelectorAll("[data-cart-open]").forEach((b) => b.addEventListener("click", openDrawer));
  document.querySelectorAll("[data-cart-close]").forEach((b) => b.addEventListener("click", closeDrawer));
  overlay && overlay.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeDrawer());

  function renderCart() {
    const count = Object.values(cart).reduce((a, b) => a + b, 0);
    document.querySelectorAll(".cart-count").forEach((el) => {
      el.textContent = count;
      el.style.display = count ? "grid" : "none";
    });
    const wrap = document.querySelector(".drawer__items");
    const totalEl = document.querySelector("[data-cart-total]");
    if (!wrap) return;
    const ids = Object.keys(cart);
    if (!ids.length) {
      wrap.innerHTML = '<div class="empty">Your cart is empty.<br>Time to treat yourself. 🍫</div>';
      if (totalEl) totalEl.textContent = money(0);
      return;
    }
    let total = 0;
    wrap.innerHTML = ids.map((id) => {
      const p = byId(id); if (!p) return "";
      const q = cart[id]; total += p.price * q;
      return `<div class="line">
        <img src="${p.images[0]}" alt="${p.title}">
        <div class="line__info">
          <h4>${p.title}</h4>
          <div class="price">${money(p.price)}</div>
          <div class="qty">
            <button data-dec="${id}" aria-label="Decrease">−</button>
            <span>${q}</span>
            <button data-inc="${id}" aria-label="Increase">+</button>
          </div>
        </div>
        <button class="line__rm" data-rm="${id}">Remove</button>
      </div>`;
    }).join("");
    if (totalEl) totalEl.textContent = money(total);
    wrap.querySelectorAll("[data-inc]").forEach((b) => b.onclick = () => setQty(b.dataset.inc, cart[b.dataset.inc] + 1));
    wrap.querySelectorAll("[data-dec]").forEach((b) => b.onclick = () => setQty(b.dataset.dec, cart[b.dataset.dec] - 1));
    wrap.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => setQty(b.dataset.rm, 0));
  }

  const checkoutBtn = document.querySelector("[data-checkout]");
  checkoutBtn && checkoutBtn.addEventListener("click", () => {
    if (!Object.keys(cart).length) return toast("Your cart is empty");
    toast("This is a demo store — checkout is not enabled.");
  });

  /* ---------- Toast ---------- */
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(() => toastEl.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ---------- Product grid rendering ---------- */
  const ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M15 18l-6-6 6-6"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 6l6 6-6 6"/></svg>';

  function cardHTML(p) {
    const priceHTML = p.price === 0 ? '<span class="free">Coming soon</span>' : money(p.price);
    const cta = !ONLINE_ORDERS
      ? ""
      : p.price === 0
      ? `<button class="card__add" disabled>Notify me</button>`
      : `<button class="card__add" data-add="${p.id}">Add to cart</button>`;
    const multi = p.images.length > 1;
    const imgs = p.images.map((src, i) =>
      `<img class="${i === 0 ? "active" : ""}" src="${src}" alt="${p.title} — photo ${i + 1}" loading="${i === 0 ? "eager" : "lazy"}">`
    ).join("");
    const dots = multi
      ? `<div class="gallery__dots">${p.images.map((_, i) => `<button class="${i === 0 ? "active" : ""}" data-dot="${i}" aria-label="Photo ${i + 1}"></button>`).join("")}</div>`
      : "";
    const nav = multi
      ? `<button class="gallery__nav prev" data-prev aria-label="Previous photo">${ARROW_L}</button>
         <button class="gallery__nav next" data-next aria-label="Next photo">${ARROW_R}</button>`
      : "";
    const pill = multi ? `<span class="count-pill">1/${p.images.length}</span>` : "";
    return `<article class="card" data-type="${p.type}">
      <div class="card__media" data-gallery>
        ${p.price === 0 ? '<span class="badge">New</span>' : ""}
        ${pill}
        <div class="gallery">${imgs}</div>
        ${nav}
        ${dots}
      </div>
      <div class="card__body">
        <span class="card__type">${p.type}</span>
        <h3 class="card__title">${p.title}</h3>
        <div class="card__price">${priceHTML}</div>
        ${cta}
      </div>
    </article>`;
  }

  function initGallery(media) {
    const imgs = [...media.querySelectorAll(".gallery img")];
    if (imgs.length < 2) return;
    const dots = [...media.querySelectorAll("[data-dot]")];
    const pill = media.querySelector(".count-pill");
    let idx = 0;
    const show = (n) => {
      idx = (n + imgs.length) % imgs.length;
      imgs.forEach((im, i) => im.classList.toggle("active", i === idx));
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      if (pill) pill.textContent = (idx + 1) + "/" + imgs.length;
    };
    const prev = media.querySelector("[data-prev]");
    const next = media.querySelector("[data-next]");
    prev && prev.addEventListener("click", (e) => { e.preventDefault(); show(idx - 1); });
    next && next.addEventListener("click", (e) => { e.preventDefault(); show(idx + 1); });
    dots.forEach((d, i) => d.addEventListener("click", () => show(i)));
  }

  function mountGrid(sel, list) {
    const grid = document.querySelector(sel);
    if (!grid) return;
    grid.innerHTML = list.map(cardHTML).join("");
    grid.querySelectorAll(".card__media[data-gallery]").forEach(initGallery);
    grid.querySelectorAll("[data-add]").forEach((b) =>
      b.addEventListener("click", () => addToCart(b.dataset.add))
    );
  }

  const all = window.PRODUCTS || [];

  // Home: featured (first 8)
  mountGrid("#featured-grid", all.slice(0, 8));

  // Shop: full grid + filters
  const shopGrid = document.querySelector("#shop-grid");
  if (shopGrid) {
    const render = (type) =>
      mountGrid("#shop-grid", type === "all" ? all : all.filter((p) => p.type === type));
    render("all");
    document.querySelectorAll(".filters button").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".filters button").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        render(b.dataset.filter);
      });
    });
  }

  /* ---------- Contact form (demo) ---------- */
  const cform = document.querySelector("#contact-form");
  cform && cform.addEventListener("submit", (e) => {
    e.preventDefault();
    cform.reset();
    toast("Thanks! We'll be in touch shortly.");
  });

  const nform = document.querySelector("#news-form");
  nform && nform.addEventListener("submit", (e) => {
    e.preventDefault();
    nform.reset();
    toast("You're subscribed — sweet!");
  });

  if (ONLINE_ORDERS) renderCart();
  document.documentElement.style.setProperty("--year", new Date().getFullYear());
  document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();
