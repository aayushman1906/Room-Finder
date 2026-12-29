document.addEventListener("DOMContentLoaded", () => {
  const user = GK.requireAuth();
  if (!user) return;

  const tabs = document.querySelectorAll(".tab-btn");
  const switchTab = (tab) => {
    tabs.forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.getElementById("tab-saved").style.display = tab === "saved" ? "block" : "none";
    document.getElementById("tab-inquiries").style.display = tab === "inquiries" ? "block" : "none";
  };
  tabs.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  if (new URLSearchParams(window.location.search).get("tab") === "inquiries") {
    switchTab("inquiries");
  }

  loadSaved();
  loadSentInquiries();
});

async function loadSaved() {
  const grid = document.getElementById("savedGrid");
  try {
    const res = await GK.api("/api/favorites");
    const props = res.properties || [];
    document.getElementById("savedCount").textContent = props.length;

    if (!props.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <div class="emoji">🤍</div>
          <h3>No saved rooms yet</h3>
          <p>Tap the heart icon on any room or flat while browsing to keep it here for quick comparison.</p>
          <a href="rooms.html" class="btn btn-primary">Browse Rooms</a>
        </div>`;
      return;
    }

    grid.innerHTML = props.map(GK.renderPropertyCard).join("");
    GK.bindFavoriteButtons(grid, (_id, saved) => {
      if (!saved) loadSaved();
    });
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><h3>Could not load saved rooms</h3><p>${GK.escapeHtml(err.message)}</p></div>`;
  }
}

async function loadSentInquiries() {
  const list = document.getElementById("sentList");
  try {
    const res = await GK.api("/api/inquiries/sent");
    const items = res.inquiries || [];
    document.getElementById("sentCount").textContent = items.length;

    if (!items.length) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="emoji">💬</div>
          <h3>No inquiries sent yet</h3>
          <p>Open any room listing to ask the owner a question or request a visit date.</p>
          <a href="rooms.html" class="btn btn-primary">Explore Listings</a>
        </div>`;
      return;
    }

    list.innerHTML = items
      .map((inq) => {
        const sCls =
          inq.status === "ACCEPTED"
            ? "badge-accepted"
            : inq.status === "DECLINED"
            ? "badge-declined"
            : inq.status === "REPLIED"
            ? "badge-replied"
            : "badge-pending";
        const visitDate = inq.preferredVisitDate
          ? new Date(inq.preferredVisitDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
          : null;

        return `
        <div class="sent-card">
          <a href="room-details.html?id=${encodeURIComponent(inq.property?.id || "")}">
            <img src="${GK.escapeHtml(GK.resolveImage(inq.property?.image))}" alt="${GK.escapeHtml(inq.property?.title || "")}">
          </a>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                <span class="badge ${sCls}">${GK.escapeHtml(inq.status)}</span>
                <span class="chip">${inq.type === "VISIT_REQUEST" ? "📅 Visit Request" : "💬 Question"}</span>
                ${visitDate ? `<span class="chip">🗓 ${GK.escapeHtml(visitDate)}</span>` : ""}
              </div>
              <small style="color:var(--text-muted)">${GK.timeAgo(inq.createdAt)}</small>
            </div>
            <h3 style="font-size:1.05rem;margin-bottom:4px">
              <a href="room-details.html?id=${encodeURIComponent(inq.property?.id || "")}">${GK.escapeHtml(inq.property?.title || "Listing")}</a>
            </h3>
            <p style="font-size:0.84rem;color:var(--text-muted);margin-bottom:8px">
              Owner: <strong>${GK.escapeHtml(inq.receiver?.name || "Owner")}</strong>
              ${inq.receiver?.phone ? ` · <a href="tel:${GK.escapeHtml(inq.receiver.phone)}" style="color:var(--primary)">📞 ${GK.escapeHtml(inq.receiver.phone)}</a>` : ""}
            </p>
            <p style="font-size:0.9rem;color:var(--text-secondary)">"${GK.escapeHtml(inq.message)}"</p>
            ${
              inq.reply
                ? `<div class="reply-box"><strong>Owner Reply:</strong> ${GK.escapeHtml(inq.reply)}</div>`
                : `<p style="font-size:0.8rem;color:var(--text-muted);margin-top:8px">Waiting for owner response...</p>`
            }
          </div>
        </div>`;
      })
      .join("");
  } catch (err) {
    list.innerHTML = `<div class="empty-state"><h3>Could not load inquiries</h3><p>${GK.escapeHtml(err.message)}</p></div>`;
  }
}
