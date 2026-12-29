document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("heroSearchForm");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    const q = document.getElementById("heroQuery")?.value.trim();
    const type = document.getElementById("heroType")?.value;
    const maxPrice = document.getElementById("heroMaxPrice")?.value.trim();

    if (q) params.set("q", q);
    if (type) params.set("type", type);
    if (maxPrice) params.set("maxPrice", maxPrice);

    window.location.href = `rooms.html${params.toString() ? `?${params.toString()}` : ""}`;
  });

  loadStats();
  loadFeatured();
});

async function loadStats() {
  try {
    const res = await GK.api("/api/stats");
    const s = res.stats || {};
    document.getElementById("statAvailable").textContent = s.availableProperties ?? 0;
    document.getElementById("statOwners").textContent = s.totalOwners ?? 0;
    document.getElementById("statCities").textContent = s.citiesCovered ?? 0;
  } catch {
    document.getElementById("statAvailable").textContent = "—";
    document.getElementById("statOwners").textContent = "—";
    document.getElementById("statCities").textContent = "—";
  }
}

async function loadFeatured() {
  const grid = document.getElementById("featuredGrid");
  if (!grid) return;
  try {
    let res = await GK.api("/api/properties?featured=true&limit=6");
    let props = res.properties || [];
    if (props.length === 0) {
      res = await GK.api("/api/properties?limit=6");
      props = res.properties || [];
    }

    if (props.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="emoji">🏠</div>
          <h3>No listings published yet</h3>
          <p>Be the first house owner to list a room or flat on GharKhoji Nepal.</p>
          <a href="add-property.html" class="btn btn-primary">Post First Listing</a>
        </div>`;
      return;
    }

    grid.innerHTML = props.map(GK.renderPropertyCard).join("");
    GK.bindFavoriteButtons(grid);
  } catch (err) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="emoji">⚠️</div>
        <h3>Could not connect to server</h3>
        <p>${GK.escapeHtml(err.message)} — make sure the backend server is running on port 5000.</p>
        <button class="btn btn-primary" onclick="location.reload()">Retry</button>
      </div>`;
  }
}
