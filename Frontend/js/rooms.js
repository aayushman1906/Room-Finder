(() => {
  let state = {
    q: "",
    city: "",
    type: "",
    minPrice: "",
    maxPrice: "",
    furnishing: "",
    tenantPref: "",
    amenities: [],
    sort: "newest",
    page: 1,
    limit: 9
  };

  const els = {};

  document.addEventListener("DOMContentLoaded", () => {
    els.form = document.getElementById("filterForm");
    els.q = document.getElementById("fQuery");
    els.city = document.getElementById("fCity");
    els.type = document.getElementById("fType");
    els.minPrice = document.getElementById("fMinPrice");
    els.maxPrice = document.getElementById("fMaxPrice");
    els.furnishing = document.getElementById("fFurnishing");
    els.tenantPref = document.getElementById("fTenantPref");
    els.sort = document.getElementById("sortSelect");
    els.grid = document.getElementById("roomsGrid");
    els.count = document.getElementById("resultsCount");
    els.pills = document.getElementById("activePills");
    els.pagination = document.getElementById("pagination");
    els.amenityPills = Array.from(document.querySelectorAll("#amenityChecks .amenity-pill"));

    readQueryParams();
    syncFormFromState();
    bindEvents();
    fetchListings();
  });

  function readQueryParams() {
    const sp = new URLSearchParams(window.location.search);
    state.q = sp.get("q") || sp.get("location") || "";
    state.city = sp.get("city") || "";
    const t = sp.get("type") || "";
    state.type = t.toLowerCase() === "room type" ? "" : t;
    state.minPrice = sp.get("minPrice") || "";
    state.maxPrice = sp.get("maxPrice") || sp.get("price") || "";
    state.furnishing = sp.get("furnishing") || "";
    state.tenantPref = sp.get("tenantPref") || "";
    state.amenities = (sp.get("amenities") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    state.sort = sp.get("sort") || "newest";
    state.page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  }

  function syncFormFromState() {
    els.q.value = state.q;
    els.city.value = state.city;
    els.type.value = state.type;
    els.minPrice.value = state.minPrice;
    els.maxPrice.value = state.maxPrice;
    els.furnishing.value = state.furnishing;
    els.tenantPref.value = state.tenantPref;
    els.sort.value = state.sort;

    els.amenityPills.forEach((pill) => {
      const cb = pill.querySelector("input");
      const active = state.amenities.includes(cb.value);
      cb.checked = active;
      pill.classList.toggle("active", active);
    });
  }

  function readFormIntoState() {
    state.q = els.q.value.trim();
    state.city = els.city.value;
    state.type = els.type.value;
    state.minPrice = els.minPrice.value.trim();
    state.maxPrice = els.maxPrice.value.trim();
    state.furnishing = els.furnishing.value;
    state.tenantPref = els.tenantPref.value;
    state.sort = els.sort.value;
    state.amenities = els.amenityPills
      .map((p) => p.querySelector("input"))
      .filter((cb) => cb.checked)
      .map((cb) => cb.value);
    state.page = 1;
  }

  function updateUrl() {
    const sp = new URLSearchParams();
    if (state.q) sp.set("q", state.q);
    if (state.city) sp.set("city", state.city);
    if (state.type) sp.set("type", state.type);
    if (state.minPrice) sp.set("minPrice", state.minPrice);
    if (state.maxPrice) sp.set("maxPrice", state.maxPrice);
    if (state.furnishing) sp.set("furnishing", state.furnishing);
    if (state.tenantPref) sp.set("tenantPref", state.tenantPref);
    if (state.amenities.length) sp.set("amenities", state.amenities.join(","));
    if (state.sort !== "newest") sp.set("sort", state.sort);
    if (state.page > 1) sp.set("page", String(state.page));
    const qs = sp.toString();
    window.history.replaceState({}, "", `rooms.html${qs ? `?${qs}` : ""}`);
  }

  function bindEvents() {
    els.form.addEventListener("submit", (e) => {
      e.preventDefault();
      readFormIntoState();
      document.getElementById("filterPanel")?.classList.remove("open");
      fetchListings();
    });

    els.sort.addEventListener("change", () => {
      state.sort = els.sort.value;
      state.page = 1;
      fetchListings();
    });

    els.amenityPills.forEach((pill) => {
      const cb = pill.querySelector("input");
      cb.addEventListener("change", () => {
        pill.classList.toggle("active", cb.checked);
      });
    });

    document.getElementById("resetFiltersBtn")?.addEventListener("click", () => {
      state = {
        q: "", city: "", type: "", minPrice: "", maxPrice: "",
        furnishing: "", tenantPref: "", amenities: [], sort: "newest", page: 1, limit: 9
      };
      syncFormFromState();
      fetchListings();
    });

    document.getElementById("mobileFilterToggle")?.addEventListener("click", () => {
      document.getElementById("filterPanel")?.classList.toggle("open");
    });
  }

  function renderActivePills() {
    const items = [];
    if (state.q) items.push({ label: `"${state.q}"`, clear: () => (state.q = "") });
    if (state.city) items.push({ label: `City: ${state.city}`, clear: () => (state.city = "") });
    if (state.type) items.push({ label: state.type, clear: () => (state.type = "") });
    if (state.minPrice) items.push({ label: `Min Rs. ${state.minPrice}`, clear: () => (state.minPrice = "") });
    if (state.maxPrice) items.push({ label: `Max Rs. ${state.maxPrice}`, clear: () => (state.maxPrice = "") });
    if (state.furnishing) items.push({ label: state.furnishing, clear: () => (state.furnishing = "") });
    if (state.tenantPref) items.push({ label: `For: ${state.tenantPref}`, clear: () => (state.tenantPref = "") });
    state.amenities.forEach((a) => {
      items.push({
        label: a,
        clear: () => (state.amenities = state.amenities.filter((x) => x !== a))
      });
    });

    els.pills.innerHTML = items
      .map(
        (it, idx) =>
          `<span class="active-pill">${GK.escapeHtml(it.label)} <button type="button" data-pill-idx="${idx}" aria-label="Remove filter">×</button></span>`
      )
      .join("");

    els.pills.querySelectorAll("button[data-pill-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.pillIdx);
        items[idx].clear();
        state.page = 1;
        syncFormFromState();
        fetchListings();
      });
    });
  }

  async function fetchListings() {
    updateUrl();
    renderActivePills();

    els.grid.innerHTML = `
      <div class="skeleton-card skeleton-shimmer"></div>
      <div class="skeleton-card skeleton-shimmer"></div>
      <div class="skeleton-card skeleton-shimmer"></div>
    `;

    const sp = new URLSearchParams();
    if (state.q) sp.set("q", state.q);
    if (state.city) sp.set("city", state.city);
    if (state.type) sp.set("type", state.type);
    if (state.minPrice) sp.set("minPrice", state.minPrice);
    if (state.maxPrice) sp.set("maxPrice", state.maxPrice);
    if (state.furnishing) sp.set("furnishing", state.furnishing);
    if (state.tenantPref) sp.set("tenantPref", state.tenantPref);
    if (state.amenities.length) sp.set("amenities", state.amenities.join(","));
    sp.set("sort", state.sort);
    sp.set("page", String(state.page));
    sp.set("limit", String(state.limit));

    try {
      const res = await GK.api(`/api/properties?${sp.toString()}`);
      const props = res.properties || [];
      const total = res.total ?? props.length;

      els.count.textContent = `${total} ${total === 1 ? "property" : "properties"} found`;

      if (props.length === 0) {
        els.grid.innerHTML = `
          <div class="empty-state">
            <div class="emoji">🔍</div>
            <h3>No rooms match your filters</h3>
            <p>Try widening your budget, clearing an amenity filter, or searching another neighborhood.</p>
            <button type="button" class="btn btn-primary" id="emptyClearBtn">Clear Filters</button>
          </div>`;
        document.getElementById("emptyClearBtn")?.addEventListener("click", () => {
          document.getElementById("resetFiltersBtn")?.click();
        });
        els.pagination.innerHTML = "";
        return;
      }

      els.grid.innerHTML = props.map(GK.renderPropertyCard).join("");
      GK.bindFavoriteButtons(els.grid);
      renderPagination(res.page, res.totalPages);
    } catch (err) {
      els.count.textContent = "Error loading listings";
      els.grid.innerHTML = `
        <div class="empty-state">
          <div class="emoji">⚠️</div>
          <h3>Failed to load properties</h3>
          <p>${GK.escapeHtml(err.message)}</p>
        </div>`;
    }
  }

  function renderPagination(current, totalPages) {
    if (!totalPages || totalPages <= 1) {
      els.pagination.innerHTML = "";
      return;
    }

    let html = `<button type="button" class="page-btn" data-page="${current - 1}" ${current <= 1 ? "disabled" : ""}>← Prev</button>`;
    for (let i = 1; i <= totalPages; i++) {
      html += `<button type="button" class="page-btn ${i === current ? "active" : ""}" data-page="${i}">${i}</button>`;
    }
    html += `<button type="button" class="page-btn" data-page="${current + 1}" ${current >= totalPages ? "disabled" : ""}>Next →</button>`;

    els.pagination.innerHTML = html;
    els.pagination.querySelectorAll(".page-btn[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = Number(btn.dataset.page);
        if (p < 1 || p > totalPages || p === current) return;
        state.page = p;
        fetchListings();
        window.scrollTo({ top: 180, behavior: "smooth" });
      });
    });
  }
})();
