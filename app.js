// ===== PRODUCT DATA =====
const PRODUCTS = [
  { id: 1, name: "Velocity X1", category: "Running", desc: "Born to break records.", price: 4999, originalPrice: 6499, badge: "NEW", img: "assets/hero_shoe.png" },
  { id: 2, name: "Aura Low", category: "Lifestyle", desc: "Pure white precision.", price: 3499, originalPrice: 4299, badge: "BESTSELLER", img: "assets/product_1.png" },
  { id: 3, name: "Kova High", category: "Premium", desc: "Copper-forged silhouette.", price: 5999, originalPrice: 7499, badge: "LIMITED", img: "assets/product_2.png" },
  { id: 4, name: "Zephyr Slip", category: "Casual", desc: "Effortless all-day wear.", price: 2799, originalPrice: 3499, badge: null, img: "assets/product_4.png" }
];

const FUSION_PRODUCTS = [
  { id: 5, name: "Kolhapuri Modern", origin: "Maharashtra", desc: "Ancient artisan cutwork meets minimalist silhouette. Hand-stitched buffalo leather.", price: 3299, img: "assets/product_3.png" },
  { id: 6, name: "Mojari Luxe", origin: "Rajasthan", desc: "Embroidered silk toe, vegetable-tanned sole. A royal heirloom reimagined.", price: 2899, img: "assets/product_1.png" },
  { id: 7, name: "Jutti Noir", origin: "Punjab", desc: "Midnight black khussa with copper thread weaving. Festival-ready elegance.", price: 2499, img: "assets/product_4.png" }
];

// ===== CART STATE =====
let cart = JSON.parse(localStorage.getItem("adax_cart") || "[]");
const GST_RATE = 0.12;

// ===== DOM REFS =====
const hamburger = document.getElementById("hamburger");
const navMenu = document.getElementById("navMenu");
const cartBtn = document.getElementById("cartBtn");
const cartSidebar = document.getElementById("cartSidebar");
const cartOverlay = document.getElementById("cartOverlay");
const cartClose = document.getElementById("cartClose");
const cartBadge = document.getElementById("cartBadge");
const cartItemsEl = document.getElementById("cartItems");
const cartEmpty = document.getElementById("cartEmpty");
const cartFooter = document.getElementById("cartFooter");
const searchToggle = document.getElementById("searchToggle");
const searchBar = document.getElementById("searchBar");
const searchClose = document.getElementById("searchClose");
const toast = document.getElementById("toast");
const header = document.getElementById("header");
const newsletterForm = document.getElementById("newsletterForm");

// ===== HAMBURGER MENU =====
function toggleMobileMenu() {
  const isOpen = navMenu.classList.toggle("open");
  hamburger.classList.toggle("active", isOpen);
  hamburger.setAttribute("aria-expanded", isOpen);
  document.body.style.overflow = isOpen ? "hidden" : "";
}
hamburger.addEventListener("click", toggleMobileMenu);
navMenu.querySelectorAll(".nav__link").forEach(link => {
  link.addEventListener("click", () => {
    navMenu.classList.remove("open");
    hamburger.classList.remove("active");
    hamburger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  });
});

// ===== SEARCH TOGGLE =====
searchToggle.addEventListener("click", () => {
  const isActive = searchBar.classList.toggle("active");
  searchToggle.setAttribute("aria-expanded", isActive);
  if (isActive) setTimeout(() => document.getElementById("searchInput").focus(), 300);
});
searchClose.addEventListener("click", () => {
  searchBar.classList.remove("active");
  searchToggle.setAttribute("aria-expanded", "false");
});

// ===== STICKY HEADER =====
window.addEventListener("scroll", () => {
  header.classList.toggle("scrolled", window.scrollY > 20);
}, { passive: true });

// ===== TOAST =====
let toastTimer;
function showToast(msg) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add("show");
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// ===== CART LOGIC =====
function updateCartBadge() {
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
  cartBadge.textContent = count;
  cartBadge.style.transform = "scale(1.3)";
  setTimeout(() => cartBadge.style.transform = "", 200);
}

function saveCart() {
  localStorage.setItem("adax_cart", JSON.stringify(cart));
}

function addToCart(productId) {
  const allProducts = [...PRODUCTS, ...FUSION_PRODUCTS];
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;
  const existing = cart.find(i => i.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart();
  updateCartBadge();
  renderCartItems();
  showToast(`✓ ${product.name} added to cart`);
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.id !== productId);
  saveCart();
  updateCartBadge();
  renderCartItems();
}

function renderCartItems() {
  if (cart.length === 0) {
    cartEmpty.style.display = "flex";
    cartFooter.style.display = "none";
    cartItemsEl.innerHTML = "";
    cartItemsEl.appendChild(cartEmpty);
    return;
  }
  cartEmpty.style.display = "none";
  cartFooter.style.display = "flex";
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const gst = Math.round(subtotal * GST_RATE);
  const total = subtotal + gst;
  document.getElementById("cartSubtotal").textContent = `₹${subtotal.toLocaleString("en-IN")}`;
  document.getElementById("cartGst").textContent = `₹${gst.toLocaleString("en-IN")}`;
  document.getElementById("cartTotal").textContent = `₹${total.toLocaleString("en-IN")}`;

  const html = cart.map(item => `
    <div class="cart-item" id="cart-item-${item.id}">
      <img class="cart-item__img" src="${item.img}" alt="${item.name}" loading="lazy" />
      <div class="cart-item__info">
        <div class="cart-item__name">${item.name} ${item.qty > 1 ? `<small style="color:var(--text-muted)">×${item.qty}</small>` : ""}</div>
        <div class="cart-item__price">₹${(item.price * item.qty).toLocaleString("en-IN")}</div>
        <span class="cart-item__remove" data-remove="${item.id}">Remove</span>
      </div>
    </div>
  `).join("");
  cartItemsEl.innerHTML = html;
  cartItemsEl.querySelectorAll("[data-remove]").forEach(btn => {
    btn.addEventListener("click", () => removeFromCart(Number(btn.dataset.remove)));
  });
}

function openCart() {
  cartSidebar.classList.add("open");
  cartOverlay.classList.add("active");
  document.body.style.overflow = "hidden";
  cartSidebar.setAttribute("aria-hidden", "false");
}

function closeCart() {
  cartSidebar.classList.remove("open");
  cartOverlay.classList.remove("active");
  document.body.style.overflow = "";
  cartSidebar.setAttribute("aria-hidden", "true");
}

cartBtn.addEventListener("click", (e) => { e.preventDefault(); openCart(); });
cartClose.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

document.getElementById("checkoutBtn")?.addEventListener("click", () => {
  showToast("🎉 Redirecting to checkout…");
  setTimeout(closeCart, 1500);
});

document.getElementById("cartShopBtn")?.addEventListener("click", closeCart);

// ===== RENDER PRODUCT CARDS =====
function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = PRODUCTS.map(p => `
    <div class="product-card" data-id="${p.id}" tabindex="0" role="article" aria-label="${p.name}">
      <div class="product-card__img-wrap">
        <img class="product-card__img" src="${p.img}" alt="${p.name}" loading="lazy" />
        ${p.badge ? `<span class="product-card__badge">${p.badge}</span>` : ""}
        <button class="product-card__wishlist" aria-label="Add ${p.name} to wishlist" data-wishlist="${p.id}">♡</button>
      </div>
      <div class="product-card__body">
        <div class="product-card__category">${p.category}</div>
        <div class="product-card__name">${p.name}</div>
        <div class="product-card__desc">${p.desc}</div>
        <div class="product-card__footer">
          <div>
            <span class="product-card__price">₹${p.price.toLocaleString("en-IN")}</span>
            <span class="product-card__price-orig">₹${p.originalPrice.toLocaleString("en-IN")}</span>
          </div>
          <button class="quick-add-btn" id="qa-${p.id}" data-add="${p.id}" aria-label="Quick add ${p.name}">Quick Add</button>
        </div>
      </div>
    </div>
  `).join("");

  grid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(Number(btn.dataset.add));
    });
  });
  grid.querySelectorAll("[data-wishlist]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      btn.classList.toggle("active");
      btn.textContent = btn.classList.contains("active") ? "♥" : "♡";
      showToast(btn.classList.contains("active") ? "❤️ Added to wishlist" : "Removed from wishlist");
    });
  });
}

// ===== RENDER FUSION CARDS =====
function renderFusion() {
  const grid = document.getElementById("fusionGrid");
  if (!grid) return;
  grid.innerHTML = FUSION_PRODUCTS.map(p => `
    <div class="fusion-card" data-id="${p.id}" tabindex="0" role="article" aria-label="${p.name}">
      <div style="overflow:hidden">
        <img class="fusion-card__img" src="${p.img}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="fusion-card__body">
        <div class="fusion-card__origin">${p.origin} Craft</div>
        <div class="fusion-card__name">${p.name}</div>
        <div class="fusion-card__desc">${p.desc}</div>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="fusion-card__price">₹${p.price.toLocaleString("en-IN")}</span>
          <button class="quick-add-btn" data-add="${p.id}" aria-label="Quick add ${p.name}">Quick Add</button>
        </div>
      </div>
    </div>
  `).join("");

  grid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      addToCart(Number(btn.dataset.add));
    });
  });
}

// ===== SCROLL ANIMATIONS =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, { threshold: 0.12 });

document.querySelectorAll("[data-animate]").forEach(el => observer.observe(el));

function addAnimations() {
  document.querySelectorAll(".product-card, .fusion-card, .feature-item").forEach((el, i) => {
    el.setAttribute("data-animate", "");
    el.style.transitionDelay = `${i * 80}ms`;
    observer.observe(el);
  });
}

// ===== NEWSLETTER =====
newsletterForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const email = document.getElementById("newsletterEmail").value;
  if (email) {
    showToast("🎉 Subscribed! Welcome to Adax.");
    newsletterForm.reset();
  }
});

// ===== INIT =====
function init() {
  renderProducts();
  renderFusion();
  addAnimations();
  updateCartBadge();
  renderCartItems();
}

document.addEventListener("DOMContentLoaded", init);
