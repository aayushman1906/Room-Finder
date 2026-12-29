(() => {
  let currentProperty = null;
  let selectedRating = 5;

  document.addEventListener("DOMContentLoaded", () => {
    const sp = new URLSearchParams(window.location.search);
    const id = sp.get("id");
    if (!id) {
      document.getElementById("pageContent").innerHTML = `
        <div class="empty-state">
          <div class="emoji">😕</div>
          <h3>Property ID missing</h3>
          <p>Choose a listing from the browse page to view its full details.</p>
          <a href="rooms.html" class="btn btn-primary">Browse Rooms</a>
        </div>`;
      return;
    }

    bindModalEvents();
    loadProperty(id);
  });

  async function loadProperty(id) {
    try {
      const res = await GK.api(`/api/properties/${encodeURIComponent(id)}`);
      currentProperty = res.property;
      renderProperty(res.property);
      renderSimilar(res.similar || []);
    } catch (err) {
      document.getElementById("pageContent").innerHTML = `
        <div class="empty-state">
          <div class="emoji">🏠</div>
          <h3>Property not found</h3>
          <p>${GK.escapeHtml(err.message)}</p>
          <a href="rooms.html" class="btn btn-primary">Back to Listings</a>
        </div>`;
    }
  }

  function renderProperty(p) {
    document.title = `${p.title} | GharKhoji Nepal`;

    const crumb = document.getElementById("breadcrumb");
    crumb.innerHTML = `
      <a href="index.html">Home</a> <span>/</span>
      <a href="rooms.html">Browse Rooms</a> <span>/</span>
      <a href="rooms.html?city=${encodeURIComponent(p.city)}">${GK.escapeHtml(p.city)}</a> <span>/</span>
      <span style="color:var(--text);font-weight:600">${GK.escapeHtml(p.title)}</span>
    `;

    const imgs = (p.images && p.images.length ? p.images : [p.image]).map(GK.resolveImage);
    const user = GK.getUser();
    const isOwnerOfThis = user && p.owner && user.id === p.owner.id;
    const ownerInitial = (p.owner?.name || "O").charAt(0).toUpperCase();
    const phone = p.owner?.phone || "";
    const hasCoords = p.latitude && p.longitude;

    const html = `
      <div class="gallery-grid">
        <div class="gallery-main">
          <img id="mainImg" src="${GK.escapeHtml(imgs[0])}" alt="${GK.escapeHtml(p.title)}">
        </div>
        <div class="gallery-thumbs" id="thumbList">
          ${imgs
            .map(
              (src, i) =>
                `<img src="${GK.escapeHtml(src)}" alt="Photo ${i + 1}" class="${i === 0 ? "active" : ""}" data-src="${GK.escapeHtml(src)}">`
            )
            .join("")}
        </div>
      </div>

      <div class="details-layout">
        <div>
          <div class="detail-block prop-heading">
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
              ${GK.statusBadge(p.status)}
              <span class="badge badge-type">${GK.escapeHtml(p.type)}</span>
              ${p.featured ? `<span class="badge badge-featured">Featured</span>` : ""}
              ${p.avgRating ? `<span class="prop-rating" style="margin-left:auto">★ ${p.avgRating} (${p.reviewCount} reviews)</span>` : ""}
            </div>
            <h1>${GK.escapeHtml(p.title)}</h1>
            <p style="color:var(--text-muted);font-size:0.95rem">
              📍 ${GK.escapeHtml(p.address ? `${p.address}, ` : "")}${GK.escapeHtml(p.location)}, ${GK.escapeHtml(p.city)} · Posted ${GK.timeAgo(p.createdAt)} · 👁 ${p.views || 0} views
            </p>

            <div class="specs-grid">
              <div class="spec-box"><small>Bedrooms</small><strong>🛏 ${p.bedrooms}</strong></div>
              <div class="spec-box"><small>Bathrooms</small><strong>🚿 ${p.bathrooms}</strong></div>
              <div class="spec-box"><small>Floor</small><strong>🏢 ${GK.escapeHtml(p.floor || "—")}</strong></div>
              <div class="spec-box"><small>Furnishing</small><strong>🪑 ${GK.escapeHtml(p.furnishing)}</strong></div>
              <div class="spec-box"><small>Tenant Pref</small><strong>👥 ${GK.escapeHtml(p.tenantPref)}</strong></div>
              <div class="spec-box"><small>Available</small><strong>📅 ${GK.escapeHtml(p.availableFrom)}</strong></div>
              ${p.areaSqFt ? `<div class="spec-box"><small>Area</small><strong>📐 ${p.areaSqFt} sq.ft</strong></div>` : ""}
            </div>
          </div>

          <div class="detail-block">
            <h2>About This Property</h2>
            <p style="color:var(--text-secondary);white-space:pre-line;line-height:1.7">${GK.escapeHtml(p.description)}</p>
          </div>

          <div class="detail-block">
            <h2>Amenities & Facilities</h2>
            <div class="amenities-list">
              ${
                p.amenities && p.amenities.length
                  ? p.amenities.map((a) => `<span class="amenity-item">✓ ${GK.escapeHtml(a)}</span>`).join("")
                  : `<span style="color:var(--text-muted)">Basic utilities available. Contact owner for specifics.</span>`
              }
            </div>
          </div>

          <div class="detail-block">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">
              <h2 style="margin:0">Location</h2>
              <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener"
                href="${
                  hasCoords
                    ? `https://www.google.com/maps?q=${p.latitude},${p.longitude}`
                    : `https://www.google.com/maps/search/${encodeURIComponent(`${p.address || p.location}, ${p.city}, Nepal`)}`
                }">
                Open in Google Maps ↗
              </a>
            </div>
            ${
              hasCoords
                ? `<div id="propertyMap"></div>`
                : `<div style="padding:26px;background:var(--bg);border-radius:12px;border:1px dashed var(--border-strong);text-align:center;color:var(--text-muted)">
                     📍 ${GK.escapeHtml(p.address || p.location)}, ${GK.escapeHtml(p.city)}, Nepal
                   </div>`
            }
          </div>

          <!-- REVIEWS -->
          <div class="detail-block">
            <h2>Ratings & Reviews (${p.reviewCount || 0})</h2>
            <div id="reviewsList">
              ${
                p.reviews && p.reviews.length
                  ? p.reviews
                      .map(
                        (r) => `
                  <div class="review-card">
                    <div class="review-head">
                      <div>
                        <strong>${GK.escapeHtml(r.user?.name || "Renter")}</strong>
                        <span style="color:#f59e0b;margin-left:8px">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
                      </div>
                      <small style="color:var(--text-muted)">${GK.timeAgo(r.createdAt)}</small>
                    </div>
                    <p style="font-size:0.9rem;color:var(--text-secondary)">${GK.escapeHtml(r.comment)}</p>
                  </div>`
                      )
                      .join("")
                  : `<p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:18px">No reviews yet. Share your experience if you have visited or stayed here.</p>`
              }
            </div>

            ${
              !isOwnerOfThis
                ? `
              <form id="reviewForm" style="margin-top:18px;padding-top:18px;border-top:1px solid var(--border)">
                <h3 style="font-size:1rem;margin-bottom:10px">Write a Review</h3>
                <div class="field">
                  <label>Your Rating</label>
                  <div class="star-picker" id="starPicker">
                    ${[1, 2, 3, 4, 5].map((n) => `<span data-star="${n}" class="${n <= 5 ? "active" : ""}">★</span>`).join("")}
                  </div>
                </div>
                <div class="field">
                  <label for="reviewComment">Comment</label>
                  <textarea id="reviewComment" rows="3" placeholder="Share honest details about water supply, owner responsiveness, neighborhood, or cleanliness..." required></textarea>
                </div>
                <button type="submit" class="btn btn-primary btn-sm">Submit Review</button>
              </form>`
                : ""
            }
          </div>
        </div>

        <!-- RIGHT SIDEBAR -->
        <aside class="sidebar-sticky">
          <div class="cost-card">
            <div class="cost-main">${GK.formatNPR(p.price)} <span>/ month</span></div>
            <div class="cost-rows">
              <div class="cost-row"><span>Security Deposit</span><strong>${p.deposit > 0 ? GK.formatNPR(p.deposit) : "None"}</strong></div>
              <div class="cost-row"><span>Electricity</span><strong>${GK.escapeHtml(p.electricityNote || "Separate Meter")}</strong></div>
              <div class="cost-row"><span>Brokerage Fee</span><strong style="color:var(--success)">Rs. 0 (Direct)</strong></div>
              <div class="cost-row"><span>Saves / Inquiries</span><strong>${p.favoritesCount || 0} saves · ${p.inquiriesCount || 0} msgs</strong></div>
            </div>

            <div class="owner-row">
              <div class="owner-avatar">${GK.escapeHtml(ownerInitial)}</div>
              <div>
                <div style="font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  ${GK.escapeHtml(p.owner?.name || "Property Owner")}
                  ${p.owner?.verified ? `<span class="badge badge-verified">✓ Verified</span>` : ""}
                </div>
                <small style="color:var(--text-muted)">
                  ${p.owner?._count?.properties || 1} listing(s) on GharKhoji
                </small>
              </div>
            </div>

            ${p.owner?.bio ? `<p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:16px">${GK.escapeHtml(p.owner.bio)}</p>` : ""}

            <div class="sidebar-actions">
              ${
                isOwnerOfThis
                  ? `
                <a href="edit-property.html?id=${encodeURIComponent(p.id)}" class="btn btn-primary">✏️ Edit My Listing</a>
                <a href="owner-dashboard.html" class="btn btn-outline">Manage in Dashboard</a>`
                  : `
                <button type="button" class="btn btn-primary" id="btnScheduleVisit">📅 Schedule a Visit</button>
                <button type="button" class="btn btn-accent" id="btnMessageOwner">💬 Send Message</button>
                ${
                  phone
                    ? `<a href="tel:${GK.escapeHtml(phone)}" class="btn btn-outline">📞 Call ${GK.escapeHtml(phone)}</a>`
                    : ""
                }`
              }
              <div class="action-row-2">
                <button type="button" class="btn btn-ghost btn-sm" id="detailFavBtn">
                  ${p.isFavorited ? "❤️ Saved" : "🤍 Save"}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" id="detailShareBtn">🔗 Share</button>
              </div>
            </div>
          </div>

          <div class="detail-block" style="padding:18px;font-size:0.82rem;color:var(--text-muted)">
            <strong style="color:var(--text);display:block;margin-bottom:6px">🛡 Safe Renting Tips</strong>
            Always visit the room in person before paying any advance deposit, verify electricity sub-meter rates, and agree on notice period terms in writing.
          </div>
        </aside>
      </div>
    `;

    document.getElementById("pageContent").innerHTML = html;

    // Gallery thumbnails
    const mainImg = document.getElementById("mainImg");
    document.querySelectorAll("#thumbList img").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        mainImg.src = thumb.dataset.src;
        document.querySelectorAll("#thumbList img").forEach((t) => t.classList.remove("active"));
        thumb.classList.add("active");
      });
    });

    // Map
    if (hasCoords && window.L) {
      const map = L.map("propertyMap").setView([p.latitude, p.longitude], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
      }).addTo(map);
      L.marker([p.latitude, p.longitude])
        .addTo(map)
        .bindPopup(`<strong>${GK.escapeHtml(p.title)}</strong><br>${GK.escapeHtml(p.location)}`)
        .openPopup();
    }

    // Buttons
    document.getElementById("btnScheduleVisit")?.addEventListener("click", () => openInquiryModal("VISIT_REQUEST"));
    document.getElementById("btnMessageOwner")?.addEventListener("click", () => openInquiryModal("MESSAGE"));

    const favBtn = document.getElementById("detailFavBtn");
    favBtn?.addEventListener("click", async () => {
      if (!GK.getToken()) {
        GK.toast("Please log in to save rooms.", "warning");
        setTimeout(() => (window.location.href = `login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}`), 800);
        return;
      }
      try {
        const res = await GK.api(`/api/favorites/${encodeURIComponent(p.id)}`, { method: "POST" });
        favBtn.textContent = res.saved ? "❤️ Saved" : "🤍 Save";
        GK.toast(res.message, res.saved ? "success" : "info");
      } catch (err) {
        GK.toast(err.message, "error");
      }
    });

    document.getElementById("detailShareBtn")?.addEventListener("click", async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: p.title, text: `${p.title} - ${GK.formatNPR(p.price)}/mo`, url: location.href });
        } else {
          await navigator.clipboard.writeText(location.href);
          GK.toast("Property link copied to clipboard!", "success");
        }
      } catch {
        // user canceled share
      }
    });

    // Star picker & review form
    const stars = document.querySelectorAll("#starPicker span");
    stars.forEach((s) => {
      s.addEventListener("click", () => {
        selectedRating = Number(s.dataset.star);
        stars.forEach((st) => st.classList.toggle("active", Number(st.dataset.star) <= selectedRating));
      });
    });

    document.getElementById("reviewForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!GK.getToken()) {
        GK.toast("Please log in to submit a review.", "warning");
        return;
      }
      const comment = document.getElementById("reviewComment").value.trim();
      try {
        await GK.api(`/api/reviews/${encodeURIComponent(p.id)}`, {
          method: "POST",
          body: JSON.stringify({ rating: selectedRating, comment })
        });
        GK.toast("Review saved! Thank you.", "success");
        loadProperty(p.id);
      } catch (err) {
        GK.toast(err.message, "error");
      }
    });
  }

  function renderSimilar(items) {
    const sec = document.getElementById("similarSection");
    const grid = document.getElementById("similarGrid");
    if (!items.length) {
      sec.style.display = "none";
      return;
    }
    sec.style.display = "block";
    grid.innerHTML = items.map(GK.renderPropertyCard).join("");
    GK.bindFavoriteButtons(grid);
  }

  function openInquiryModal(defaultType) {
    if (!GK.getToken()) {
      GK.toast("Please log in first to message the house owner.", "warning");
      setTimeout(() => {
        window.location.href = `login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}`;
      }, 900);
      return;
    }
    const modal = document.getElementById("inquiryModal");
    const typeSel = document.getElementById("inqType");
    const dateWrap = document.getElementById("visitDateWrap");
    const title = document.getElementById("inquiryModalTitle");

    typeSel.value = defaultType;
    dateWrap.style.display = defaultType === "VISIT_REQUEST" ? "block" : "none";
    title.textContent = defaultType === "VISIT_REQUEST" ? "Schedule a Property Visit" : "Send Message to Owner";

    const visitInput = document.getElementById("inqVisitDate");
    if (!visitInput.value) {
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      visitInput.min = new Date().toISOString().split("T")[0];
      visitInput.value = tomorrow;
    }

    modal.classList.add("open");
  }

  function bindModalEvents() {
    const modal = document.getElementById("inquiryModal");
    const typeSel = document.getElementById("inqType");
    const dateWrap = document.getElementById("visitDateWrap");
    const title = document.getElementById("inquiryModalTitle");

    document.getElementById("closeInquiryModal")?.addEventListener("click", () => modal.classList.remove("open"));
    modal?.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.remove("open");
    });

    typeSel?.addEventListener("change", () => {
      const isVisit = typeSel.value === "VISIT_REQUEST";
      dateWrap.style.display = isVisit ? "block" : "none";
      title.textContent = isVisit ? "Schedule a Property Visit" : "Send Message to Owner";
    });

    document.getElementById("inquiryForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentProperty) return;
      const btn = document.getElementById("submitInquiryBtn");
      btn.disabled = true;
      btn.textContent = "Sending...";

      try {
        const type = typeSel.value;
        const message = document.getElementById("inqMessage").value.trim();
        const preferredVisitDate = document.getElementById("inqVisitDate").value;

        const res = await GK.api("/api/inquiries", {
          method: "POST",
          body: JSON.stringify({
            propertyId: currentProperty.id,
            type,
            message,
            preferredVisitDate: type === "VISIT_REQUEST" ? preferredVisitDate : null
          })
        });

        GK.toast(res.message, "success");
        document.getElementById("inquiryForm").reset();
        modal.classList.remove("open");
      } catch (err) {
        GK.toast(err.message, "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Send to Owner";
      }
    });
  }
})();
