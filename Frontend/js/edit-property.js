const ALL_AMENITIES = [
  "WiFi", "Parking", "Kitchen", "Furnished", "Attached Bathroom",
  "Hot Water", "Water Supply", "Balcony", "CCTV", "Solar Backup", "Laundry", "Pet Friendly"
];

document.addEventListener("DOMContentLoaded", async () => {
  const user = GK.requireAuth();
  if (!user) return;

  const id = new URLSearchParams(window.location.search).get("id");
  const card = document.getElementById("editCard");
  if (!id) {
    card.innerHTML = `<div class="empty-state"><h3>Missing property ID</h3><a href="owner-dashboard.html" class="btn btn-primary">Back to Dashboard</a></div>`;
    return;
  }

  try {
    const res = await GK.api(`/api/properties/${encodeURIComponent(id)}?trackView=false`);
    const p = res.property;
    if (p.ownerId !== user.id && user.role !== "ADMIN") {
      card.innerHTML = `<div class="empty-state"><h3>Not authorized</h3><p>You can only edit your own listings.</p><a href="owner-dashboard.html" class="btn btn-primary">Back to Dashboard</a></div>`;
      return;
    }

    const activeSet = new Set(p.amenities || []);

    card.innerHTML = `
      <form id="editForm">
        <div class="field">
          <label for="eTitle">Title</label>
          <input type="text" id="eTitle" value="${GK.escapeHtml(p.title)}" required>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label for="eStatus">Availability Status</label>
            <select id="eStatus">
              <option value="AVAILABLE" ${p.status === "AVAILABLE" ? "selected" : ""}>Available</option>
              <option value="RESERVED" ${p.status === "RESERVED" ? "selected" : ""}>Reserved</option>
              <option value="RENTED" ${p.status === "RENTED" ? "selected" : ""}>Rented Out</option>
            </select>
          </div>
          <div class="field">
            <label for="eType">Type</label>
            <select id="eType">
              ${["Single Room", "Room & Kitchen", "Flat", "Apartment", "House", "Hostel"]
                .map((t) => `<option value="${t}" ${p.type === t ? "selected" : ""}>${t}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="eCity">City</label>
            <input type="text" id="eCity" value="${GK.escapeHtml(p.city)}" required>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label for="eLocation">Area / Neighborhood</label>
            <input type="text" id="eLocation" value="${GK.escapeHtml(p.location)}" required>
          </div>
          <div class="field">
            <label for="ePrice">Monthly Rent (NPR)</label>
            <input type="number" id="ePrice" value="${p.price}" min="1" required>
          </div>
          <div class="field">
            <label for="eDeposit">Deposit (NPR)</label>
            <input type="number" id="eDeposit" value="${p.deposit || 0}" min="0">
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label for="eFurnishing">Furnishing</label>
            <select id="eFurnishing">
              ${["Unfurnished", "Semi-Furnished", "Fully Furnished"]
                .map((f) => `<option value="${f}" ${p.furnishing === f ? "selected" : ""}>${f}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="eTenantPref">Tenant Preference</label>
            <select id="eTenantPref">
              ${["Any", "Family", "Students", "Working Professionals", "Female Only", "Male Only"]
                .map((t) => `<option value="${t}" ${p.tenantPref === t ? "selected" : ""}>${t}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="eElectricity">Electricity Note</label>
            <input type="text" id="eElectricity" value="${GK.escapeHtml(p.electricityNote || "")}">
          </div>
        </div>
        <div class="field">
          <label for="eDesc">Description</label>
          <textarea id="eDesc" rows="5" required>${GK.escapeHtml(p.description)}</textarea>
        </div>
        <div class="field">
          <label>Amenities</label>
          <div class="amenity-select-grid" id="eAmenities">
            ${ALL_AMENITIES.map(
              (a) =>
                `<label class="amenity-opt ${activeSet.has(a) ? "active" : ""}"><input type="checkbox" value="${a}" ${activeSet.has(a) ? "checked" : ""}>${a}</label>`
            ).join("")}
          </div>
        </div>
        <div class="field">
          <label for="eImage">Cover Image URL</label>
          <input type="text" id="eImage" value="${GK.escapeHtml(p.image || "")}">
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:20px;flex-wrap:wrap">
          <a href="owner-dashboard.html" class="btn btn-ghost">Cancel</a>
          <button type="submit" class="btn btn-primary" id="saveEditBtn">Save Changes</button>
        </div>
      </form>
    `;

    card.querySelectorAll("#eAmenities .amenity-opt").forEach((pill) => {
      const cb = pill.querySelector("input");
      cb.addEventListener("change", () => pill.classList.toggle("active", cb.checked));
    });

    document.getElementById("editForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("saveEditBtn");
      btn.disabled = true;
      btn.textContent = "Saving...";

      const amenities = Array.from(card.querySelectorAll("#eAmenities input:checked")).map((c) => c.value);

      try {
        await GK.api(`/api/properties/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify({
            title: document.getElementById("eTitle").value.trim(),
            status: document.getElementById("eStatus").value,
            type: document.getElementById("eType").value,
            city: document.getElementById("eCity").value.trim(),
            location: document.getElementById("eLocation").value.trim(),
            price: Number(document.getElementById("ePrice").value),
            deposit: Number(document.getElementById("eDeposit").value) || 0,
            furnishing: document.getElementById("eFurnishing").value,
            tenantPref: document.getElementById("eTenantPref").value,
            electricityNote: document.getElementById("eElectricity").value.trim(),
            description: document.getElementById("eDesc").value.trim(),
            image: document.getElementById("eImage").value.trim(),
            amenities
          })
        });
        GK.toast("Listing updated!", "success");
        setTimeout(() => (window.location.href = "owner-dashboard.html"), 600);
      } catch (err) {
        GK.toast(err.message, "error");
        btn.disabled = false;
        btn.textContent = "Save Changes";
      }
    });
  } catch (err) {
    card.innerHTML = `<div class="empty-state"><h3>Could not load property</h3><p>${GK.escapeHtml(err.message)}</p></div>`;
  }
});
