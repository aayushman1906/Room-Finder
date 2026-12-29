document.addEventListener("DOMContentLoaded", () => {
  const user = GK.requireAuth();
  if (!user) return;

  document.getElementById("dashGreeting").textContent = `Welcome, ${user.name.split(" ")[0]}`;

  if (user.role !== "OWNER") {
    const notice = document.getElementById("roleNotice");
    notice.style.display = "block";
    document.getElementById("switchToOwnerBtn")?.addEventListener("click", async () => {
      try {
        const res = await GK.api("/api/auth/profile", {
          method: "PUT",
          body: JSON.stringify({ role: "OWNER" })
        });
        GK.setSession(res.token, res.user);
        GK.toast("Account switched to House Owner!", "success");
        notice.style.display = "none";
        GK.refreshNavbar();
      } catch (err) {
        GK.toast(err.message, "error");
      }
    });
  }

  // Tabs
  const tabBtns = document.querySelectorAll(".tab-btn");
  const switchTab = (tab) => {
    tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.getElementById("tab-listings").style.display = tab === "listings" ? "block" : "none";
    document.getElementById("tab-inquiries").style.display = tab === "inquiries" ? "block" : "none";
  };
  tabBtns.forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));

  const sp = new URLSearchParams(window.location.search);
  if (sp.get("tab") === "inquiries") switchTab("inquiries");

  loadDashboard();
});

async function loadDashboard() {
  await Promise.all([loadMyProperties(), loadInquiries()]);
}

async function loadMyProperties() {
  const container = document.getElementById("ownerListingsContainer");
  try {
    const res = await GK.api("/api/properties/owner/my");
    const s = res.stats || {};
    const props = res.properties || [];

    document.getElementById("kpiTotal").textContent = s.total ?? 0;
    document.getElementById("kpiAvailable").textContent = s.available ?? 0;
    document.getElementById("kpiViews").textContent = s.totalViews ?? 0;
    document.getElementById("kpiSaves").textContent = s.totalFavorites ?? 0;
    document.getElementById("kpiInquiries").textContent = s.totalInquiries ?? 0;
    document.getElementById("tabListingsCount").textContent = props.length;

    if (props.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="emoji">🏢</div>
          <h3>No properties listed yet</h3>
          <p>Publish your first room, flat, or apartment to start receiving direct tenant inquiries.</p>
          <a href="add-property.html" class="btn btn-primary">Post Your First Property</a>
        </div>`;
      return;
    }

    container.innerHTML = props
      .map(
        (p) => `
      <div class="owner-listing-card" data-prop-id="${GK.escapeHtml(p.id)}">
        <a href="room-details.html?id=${encodeURIComponent(p.id)}">
          <img src="${GK.escapeHtml(GK.resolveImage(p.image))}" alt="${GK.escapeHtml(p.title)}">
        </a>
        <div class="owner-listing-body">
          <div class="owner-listing-top">
            <div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
                ${GK.statusBadge(p.status)}
                <span class="chip">${GK.escapeHtml(p.type)}</span>
                <span class="chip">👁 ${p.views || 0} views</span>
                <span class="chip">❤️ ${p.favoritesCount || 0} saves</span>
                <span class="chip">💬 ${p.inquiriesCount || 0} inquiries</span>
              </div>
              <h3 style="font-size:1.12rem;font-weight:700">${GK.escapeHtml(p.title)}</h3>
              <p style="font-size:0.86rem;color:var(--text-muted)">📍 ${GK.escapeHtml(p.location)}, ${GK.escapeHtml(p.city)} · Updated ${GK.timeAgo(p.updatedAt || p.createdAt)}</p>
            </div>
            <div style="text-align:right">
              <div style="font-size:1.2rem;font-weight:800;color:var(--primary)">${GK.formatNPR(p.price)}</div>
              <small style="color:var(--text-muted)">per month</small>
            </div>
          </div>

          <div class="owner-listing-actions">
            <label style="font-size:0.8rem;color:var(--text-muted);font-weight:600">Status:</label>
            <select class="status-select" data-status-id="${GK.escapeHtml(p.id)}">
              <option value="AVAILABLE" ${p.status === "AVAILABLE" ? "selected" : ""}>Available</option>
              <option value="RESERVED" ${p.status === "RESERVED" ? "selected" : ""}>Reserved</option>
              <option value="RENTED" ${p.status === "RENTED" ? "selected" : ""}>Rented Out</option>
            </select>
            <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">
              <a href="room-details.html?id=${encodeURIComponent(p.id)}" class="btn btn-ghost btn-sm">View</a>
              <a href="edit-property.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline btn-sm">✏️ Edit</a>
              <button type="button" class="btn btn-danger btn-sm" data-delete-id="${GK.escapeHtml(p.id)}">Delete</button>
            </div>
          </div>
        </div>
      </div>`
      )
      .join("");

    // Bind status change
    container.querySelectorAll(".status-select[data-status-id]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.dataset.statusId;
        try {
          await GK.api(`/api/properties/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify({ status: sel.value })
          });
          GK.toast(`Listing marked as ${sel.value.toLowerCase()}.`, "success");
          loadMyProperties();
        } catch (err) {
          GK.toast(err.message, "error");
        }
      });
    });

    // Bind delete
    container.querySelectorAll("button[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Delete this property permanently? All inquiries and saves for it will also be removed.")) {
          return;
        }
        const id = btn.dataset.deleteId;
        try {
          await GK.api(`/api/properties/${encodeURIComponent(id)}`, { method: "DELETE" });
          GK.toast("Property deleted.", "info");
          loadDashboard();
        } catch (err) {
          GK.toast(err.message, "error");
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="emoji">⚠️</div><h3>Error loading listings</h3><p>${GK.escapeHtml(err.message)}</p></div>`;
  }
}

async function loadInquiries() {
  const container = document.getElementById("ownerInquiriesContainer");
  try {
    const res = await GK.api("/api/inquiries/received");
    const list = res.inquiries || [];
    const unread = res.unreadCount || 0;

    const badge = document.getElementById("tabUnreadBadge");
    if (unread > 0) {
      badge.textContent = unread;
      badge.style.display = "inline-flex";
    } else {
      badge.style.display = "none";
    }

    if (list.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="emoji">📬</div>
          <h3>No tenant inquiries yet</h3>
          <p>When renters message you or request a property visit, their details and actions will appear here.</p>
        </div>`;
      return;
    }

    container.innerHTML = list
      .map((inq) => {
        const sCls =
          inq.status === "ACCEPTED"
            ? "badge-accepted"
            : inq.status === "DECLINED"
            ? "badge-declined"
            : inq.status === "REPLIED"
            ? "badge-replied"
            : "badge-pending";
        const isVisit = inq.type === "VISIT_REQUEST";
        const visitDate = inq.preferredVisitDate
          ? new Date(inq.preferredVisitDate).toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric"
            })
          : null;

        return `
        <div class="inquiry-card ${inq.read ? "" : "unread"}" data-inq-id="${GK.escapeHtml(inq.id)}">
          <div class="inquiry-head">
            <div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                <span class="badge ${sCls}">${GK.escapeHtml(inq.status)}</span>
                <span class="chip">${isVisit ? "📅 Visit Request" : "💬 Question"}</span>
                ${!inq.read ? `<span class="badge badge-featured">New</span>` : ""}
              </div>
              <h3 style="font-size:1.05rem">${GK.escapeHtml(inq.sender?.name || "Renter")}</h3>
            </div>
            <small style="color:var(--text-muted)">${GK.timeAgo(inq.createdAt)}</small>
          </div>

          <div class="inquiry-meta">
            <span>🏠 <a href="room-details.html?id=${encodeURIComponent(inq.property?.id || "")}" style="color:var(--primary);font-weight:600">${GK.escapeHtml(inq.property?.title || "Listing")}</a></span>
            ${inq.sender?.phone ? `<span>📞 <a href="tel:${GK.escapeHtml(inq.sender.phone)}">${GK.escapeHtml(inq.sender.phone)}</a></span>` : ""}
            <span>✉️ ${GK.escapeHtml(inq.sender?.email || "")}</span>
            ${visitDate ? `<span style="color:var(--accent);font-weight:700">🗓 Requested: ${GK.escapeHtml(visitDate)}</span>` : ""}
          </div>

          <div class="inquiry-msg">${GK.escapeHtml(inq.message)}</div>

          ${
            inq.reply
              ? `<div class="inquiry-reply-box"><strong>Your Reply:</strong> ${GK.escapeHtml(inq.reply)}</div>`
              : ""
          }

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${
              isVisit && inq.status !== "ACCEPTED"
                ? `<button type="button" class="btn btn-primary btn-sm" data-inq-action="ACCEPTED" data-inq-target="${GK.escapeHtml(inq.id)}">✓ Accept Visit</button>`
                : ""
            }
            ${
              inq.status !== "DECLINED"
                ? `<button type="button" class="btn btn-danger btn-sm" data-inq-action="DECLINED" data-inq-target="${GK.escapeHtml(inq.id)}">Decline</button>`
                : ""
            }
          </div>

          <form class="reply-form" data-reply-form="${GK.escapeHtml(inq.id)}">
            <input type="text" placeholder="Write a quick reply to ${GK.escapeHtml((inq.sender?.name || "renter").split(" ")[0])}..." value="${GK.escapeHtml(inq.reply || "")}" required>
            <button type="submit" class="btn btn-outline btn-sm">Send Reply</button>
          </form>
        </div>`;
      })
      .join("");

    // Action buttons (Accept / Decline)
    container.querySelectorAll("button[data-inq-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.inqTarget;
        const status = btn.dataset.inqAction;
        try {
          await GK.api(`/api/inquiries/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify({
              status,
              reply:
                status === "ACCEPTED"
                  ? "Your visit request is accepted! Looking forward to showing you the property."
                  : "Thank you for reaching out. Unfortunately this request cannot be accommodated right now."
            })
          });
          GK.toast(`Inquiry marked as ${status.toLowerCase()}.`, "success");
          loadInquiries();
          GK.refreshNavbar();
        } catch (err) {
          GK.toast(err.message, "error");
        }
      });
    });

    // Reply form
    container.querySelectorAll("form[data-reply-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = form.dataset.replyForm;
        const reply = form.querySelector("input").value.trim();
        if (!reply) return;
        try {
          await GK.api(`/api/inquiries/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify({ reply })
          });
          GK.toast("Reply sent to renter!", "success");
          loadInquiries();
          GK.refreshNavbar();
        } catch (err) {
          GK.toast(err.message, "error");
        }
      });
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="emoji">⚠️</div><h3>Error loading inquiries</h3><p>${GK.escapeHtml(err.message)}</p></div>`;
  }
}
