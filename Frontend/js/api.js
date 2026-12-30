/* ======================================================
   GHARKHOJI NEPAL — SHARED API, AUTH & UI HELPERS
   Loaded on every page before page-specific scripts
====================================================== */

const GK = (() => {
  // Set PROD_API_BASE to your deployed Render/Railway backend URL (no trailing slash)
  // e.g. "https://gharkhoji-backend.onrender.com"
  const PROD_API_BASE = "https://room-finder-ke0f.onrender.com";

  const isLocal =
    window.location.protocol === "file:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const API_BASE =
    window.GK_API_BASE ||
    (isLocal
      ? window.location.port === "5000"
        ? ""
        : "http://localhost:5000"
      : PROD_API_BASE || window.location.origin);

  const TOKEN_KEY = "gk_token";
  const USER_KEY = "gk_user";

  const getToken = () => localStorage.getItem(TOKEN_KEY);

  const getUser = () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const setSession = (token, user) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  };

  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  };

  const resolveImage = (url) => {
    if (!url) return "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&auto=format&fit=crop";
    if (url.startsWith("/uploads/")) return `${API_BASE}${url}`;
    return url;
  };

  const escapeHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const formatNPR = (amount) => {
    const n = Number(amount) || 0;
    return `Rs. ${n.toLocaleString("en-IN")}`;
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 2) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const api = async (path, options = {}) => {
    const method = (options.method || "GET").toUpperCase();
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const doFetch = () =>
      fetch(`${API_BASE}${path}`, {
        ...options,
        headers
      });

    let res;
    try {
      res = await doFetch();
      if (method === "GET" && res.status >= 500) {
        await new Promise((r) => setTimeout(r, 450));
        res = await doFetch();
      }
    } catch (netErr) {
      if (method === "GET") {
        await new Promise((r) => setTimeout(r, 450));
        res = await doFetch();
      } else {
        throw netErr;
      }
    }

    let data = {};
    const contentType = res.headers.get("content-type") || "";
    try {
      if (contentType.includes("application/json")) {
        data = await res.json();
      } else {
        throw new Error("Non-JSON response");
      }
    } catch {
      const hint = !isLocal && !PROD_API_BASE
        ? "Backend server is not connected yet. Deploy Backend/ to Render/Railway and set PROD_API_BASE in Frontend/js/api.js."
        : "Unexpected server response.";
      data = { success: false, message: hint };
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  };

  const toast = (message, type = "info") => {
    let container = document.getElementById("gk-toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "gk-toast-container";
      document.body.appendChild(container);
    }
    const icon = type === "success" ? "✓" : type === "error" ? "!" : type === "warning" ? "⚠" : "ℹ";
    const el = document.createElement("div");
    el.className = `gk-toast ${type}`;
    el.innerHTML = `<strong>${icon}</strong><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3400);
  };

  const statusBadge = (status) => {
    const s = String(status || "AVAILABLE").toUpperCase();
    const cls = s === "AVAILABLE" ? "badge-available" : s === "RESERVED" ? "badge-reserved" : "badge-rented";
    const label = s === "AVAILABLE" ? "Available" : s === "RESERVED" ? "Reserved" : "Rented";
    return `<span class="badge ${cls}">${label}</span>`;
  };

  const renderPropertyCard = (prop) => {
    const imgUrl = resolveImage(prop.image || (prop.images && prop.images[0]));
    const isFav = Boolean(prop.isFavorited);
    const amenities = (prop.amenities || []).slice(0, 3);
    const ratingHtml =
      prop.avgRating !== null && prop.avgRating !== undefined
        ? `<span class="prop-rating">★ ${prop.avgRating} (${prop.reviewCount})</span>`
        : `<span class="chip">${escapeHtml(prop.furnishing || "Unfurnished")}</span>`;

    return `
      <article class="prop-card" data-id="${escapeHtml(prop.id)}">
        <div class="prop-media">
          <a href="room-details.html?id=${encodeURIComponent(prop.id)}">
            <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(prop.title)}">
          </a>
          <div class="prop-media-top">
            <div class="prop-badges-left">
              ${prop.featured ? `<span class="badge badge-featured">Featured</span>` : ""}
              ${statusBadge(prop.status)}
            </div>
            <button type="button" class="fav-toggle" data-fav-id="${escapeHtml(prop.id)}" title="${isFav ? "Remove from saved" : "Save room"}">
              ${isFav ? "❤️" : "🤍"}
            </button>
          </div>
          <div class="prop-media-bottom">
            <span class="badge badge-type">${escapeHtml(prop.type)}</span>
            ${prop.owner?.verified ? `<span class="badge badge-verified">✓ Verified Owner</span>` : ""}
          </div>
        </div>
        <div class="prop-body">
          <a href="room-details.html?id=${encodeURIComponent(prop.id)}">
            <h3 class="prop-title">${escapeHtml(prop.title)}</h3>
          </a>
          <div class="prop-location">📍 ${escapeHtml(prop.location)}, ${escapeHtml(prop.city)}</div>
          <div class="prop-meta">
            <span class="chip">🛏 ${prop.bedrooms} Bed</span>
            <span class="chip">🚿 ${prop.bathrooms} Bath</span>
            ${amenities.map((a) => `<span class="chip">${escapeHtml(a)}</span>`).join("")}
          </div>
          <div class="prop-footer">
            <div>
              <div class="prop-price">${formatNPR(prop.price)} <span>/ mo</span></div>
              <div style="margin-top:4px">${ratingHtml}</div>
            </div>
            <a href="room-details.html?id=${encodeURIComponent(prop.id)}" class="btn btn-primary btn-sm">View Details</a>
          </div>
        </div>
      </article>
    `;
  };

  const bindFavoriteButtons = (root = document, onToggle) => {
    root.querySelectorAll(".fav-toggle[data-fav-id]").forEach((btn) => {
      if (btn.dataset.bound === "1") return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!getToken()) {
          toast("Please log in to save rooms to your favorites.", "warning");
          setTimeout(() => {
            window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
          }, 900);
          return;
        }

        const id = btn.dataset.favId;
        btn.disabled = true;
        try {
          const res = await api(`/api/favorites/${encodeURIComponent(id)}`, { method: "POST" });
          btn.textContent = res.saved ? "❤️" : "🤍";
          btn.title = res.saved ? "Remove from saved" : "Save room";
          toast(res.message, res.saved ? "success" : "info");
          if (typeof onToggle === "function") onToggle(id, res.saved);
        } catch (err) {
          toast(err.message, "error");
        } finally {
          btn.disabled = false;
        }
      });
    });
  };

  const refreshNavbar = async () => {
    const slot = document.getElementById("gk-navbar");
    if (!slot) return;

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const user = getUser();
    const isOwner = user && user.role === "OWNER";

    const links = [
      { href: "index.html", label: "Home" },
      { href: "rooms.html", label: "Browse Rooms" },
      ...(user
        ? isOwner
          ? [
              { href: "owner-dashboard.html", label: "Owner Dashboard" },
              { href: "add-property.html", label: "Post Property" }
            ]
          : [
              { href: "favorites.html", label: "Saved & Requests" },
              { href: "add-property.html", label: "List a Property" }
            ]
        : [{ href: "add-property.html", label: "For Owners" }])
    ];

    const initial = user ? (user.name || "U").trim().charAt(0).toUpperCase() : "";

    slot.innerHTML = `
      <header class="gk-nav" id="gkNavBar">
        <div class="gk-nav-inner">
          <a href="index.html" class="gk-logo">
            <span class="gk-logo-mark">🏠</span>
            <span>GharKhoji</span>
          </a>

          <ul class="gk-nav-links" id="gkNavLinks">
            ${links
              .map(
                (l) =>
                  `<li><a href="${l.href}" class="${currentPage === l.href ? "active" : ""}">${l.label}</a></li>`
              )
              .join("")}
          </ul>

          <div class="gk-nav-actions">
            ${
              user
                ? `
              <div class="gk-user-menu">
                <button type="button" class="gk-user-trigger" id="gkUserTrigger">
                  <span class="gk-avatar-sm">${escapeHtml(initial)}</span>
                  <span class="gk-user-name">${escapeHtml(user.name.split(" ")[0])}</span>
                  <span class="gk-role-pill ${isOwner ? "owner" : "renter"}">${isOwner ? "Owner" : "Renter"}</span>
                  <span id="gkNavUnread" class="gk-badge-dot" style="display:none">0</span>
                </button>
                <div class="gk-dropdown" id="gkUserDropdown">
                  <div class="gk-dropdown-header">
                    <strong>${escapeHtml(user.name)}</strong>
                    <small>${escapeHtml(user.email)}</small>
                  </div>
                  ${
                    isOwner
                      ? `<a href="owner-dashboard.html"><span>🏢 Owner Dashboard</span></a>
                         <a href="add-property.html"><span>➕ Post New Property</span></a>`
                      : `<a href="favorites.html"><span>❤️ Saved Rooms</span></a>
                         <a href="favorites.html?tab=inquiries"><span>💬 My Inquiries</span></a>`
                  }
                  <a href="favorites.html"><span>🔖 Favorites & Visits</span></a>
                  <a href="profile.html"><span>👤 Profile & Account</span></a>
                  <button type="button" class="logout-item" id="gkLogoutBtn"><span>↩ Log Out</span></button>
                </div>
              </div>`
                : `
              <a href="login.html" class="btn btn-ghost btn-sm">Log In</a>
              <a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>`
            }
            <button type="button" class="gk-mobile-toggle" id="gkMobileToggle" aria-label="Menu">☰</button>
          </div>
        </div>
      </header>
    `;

    const navBar = document.getElementById("gkNavBar");
    window.addEventListener("scroll", () => {
      navBar?.classList.toggle("scrolled", window.scrollY > 20);
    });

    const trigger = document.getElementById("gkUserTrigger");
    const dropdown = document.getElementById("gkUserDropdown");
    trigger?.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdown?.classList.toggle("open");
    });
    document.addEventListener("click", () => dropdown?.classList.remove("open"));

    document.getElementById("gkMobileToggle")?.addEventListener("click", () => {
      document.getElementById("gkNavLinks")?.classList.toggle("open");
    });

    document.getElementById("gkLogoutBtn")?.addEventListener("click", () => {
      clearSession();
      toast("Logged out successfully.", "info");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 400);
    });

    if (getToken()) {
      try {
        const res = await api("/api/auth/me");
        if (res.user) setSession(null, res.user);
        const unread = res.counts?.unreadInquiries || 0;
        const badge = document.getElementById("gkNavUnread");
        if (badge && unread > 0) {
          badge.textContent = unread;
          badge.style.display = "inline-flex";
        }
      } catch (err) {
        if (err.status === 401) {
          clearSession();
          refreshNavbar();
        }
      }
    }
  };

  const renderFooter = () => {
    const slot = document.getElementById("gk-footer");
    if (!slot) return;
    slot.innerHTML = `
      <footer class="gk-footer">
        <div class="container">
          <div class="gk-footer-grid">
            <div>
              <a href="index.html" class="gk-logo" style="color:#fff;margin-bottom:12px">
                <span class="gk-logo-mark">🏠</span>
                <span>GharKhoji Nepal</span>
              </a>
              <p style="font-size:0.88rem;color:#94a3b8;max-width:300px">
                Connecting renters directly with verified house owners across Nepal. Transparent pricing, visit scheduling, and zero brokerage fees.
              </p>
            </div>
            <div>
              <h4>For Renters</h4>
              <ul>
                <li><a href="rooms.html">Browse All Rooms</a></li>
                <li><a href="rooms.html?type=Single+Room">Single Rooms</a></li>
                <li><a href="rooms.html?type=Flat">Flats & Apartments</a></li>
                <li><a href="favorites.html">Saved Rooms & Visits</a></li>
              </ul>
            </div>
            <div>
              <h4>For House Owners</h4>
              <ul>
                <li><a href="add-property.html">Post Your Property</a></li>
                <li><a href="owner-dashboard.html">Owner Dashboard</a></li>
                <li><a href="signup.html?role=OWNER">Register as Owner</a></li>
                <li><a href="profile.html">Account Settings</a></li>
              </ul>
            </div>
            <div>
              <h4>Popular Cities</h4>
              <ul>
                <li><a href="rooms.html?city=Kathmandu">Kathmandu</a></li>
                <li><a href="rooms.html?city=Lalitpur">Lalitpur</a></li>
                <li><a href="rooms.html?city=Pokhara">Pokhara</a></li>
                <li><a href="rooms.html?city=Bhaktapur">Bhaktapur</a></li>
                <li><a href="rooms.html?city=Chitwan">Chitwan</a></li>
              </ul>
            </div>
          </div>
          <div class="gk-footer-bottom">
            <span>© 2026 GharKhoji Nepal. Built for house owners & renters.</span>
            <span>Direct Contact · Zero Brokerage · Verified Listings</span>
          </div>
        </div>
      </footer>
    `;
  };

  const requireAuth = (role) => {
    const token = getToken();
    const user = getUser();
    if (!token || !user) {
      toast("Please log in to access this page.", "warning");
      window.location.href = `login.html?next=${encodeURIComponent(window.location.pathname.split("/").pop() + window.location.search)}`;
      return null;
    }
    if (role && user.role !== role) {
      return user;
    }
    return user;
  };

  const fileToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read file."));
      reader.readAsDataURL(file);
    });

  document.addEventListener("DOMContentLoaded", () => {
    refreshNavbar();
    renderFooter();
  });

  return {
    API_BASE,
    getToken,
    getUser,
    setSession,
    clearSession,
    resolveImage,
    escapeHtml,
    formatNPR,
    timeAgo,
    api,
    toast,
    statusBadge,
    renderPropertyCard,
    bindFavoriteButtons,
    refreshNavbar,
    requireAuth,
    fileToDataUrl
  };
})();
