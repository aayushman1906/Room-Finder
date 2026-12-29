(() => {
  const uploadedImages = [];

  document.addEventListener("DOMContentLoaded", () => {
    const user = GK.requireAuth();
    if (!user) return;

    if (user.phone) {
      const phoneEl = document.getElementById("phone");
      if (phoneEl) phoneEl.value = user.phone;
    }

    // Amenity pill toggles
    document.querySelectorAll("#amenitiesPicker .amenity-opt").forEach((pill) => {
      const cb = pill.querySelector("input");
      cb.addEventListener("change", () => pill.classList.toggle("active", cb.checked));
    });

    // File upload
    document.getElementById("imageFiles")?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          GK.toast(`${file.name} is over 5 MB.`, "warning");
          continue;
        }
        try {
          const dataUrl = await GK.fileToDataUrl(file);
          const res = await GK.api("/api/upload", {
            method: "POST",
            body: JSON.stringify({ dataUrl, filename: file.name })
          });
          uploadedImages.push(res.url);
          renderPreviews();
          GK.toast(`Uploaded ${file.name}`, "success");
        } catch (err) {
          GK.toast(err.message, "error");
        }
      }
      e.target.value = "";
    });

    // Paste URL
    document.getElementById("addImageUrlBtn")?.addEventListener("click", () => {
      const input = document.getElementById("imageUrlInput");
      const url = input.value.trim();
      if (!url || !/^https?:\/\//i.test(url)) {
        GK.toast("Please enter a valid http/https image URL.", "warning");
        return;
      }
      uploadedImages.push(url);
      input.value = "";
      renderPreviews();
    });

    // Submit form
    document.getElementById("addPropertyForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("publishBtn");
      btn.disabled = true;
      btn.textContent = "Publishing...";

      const amenities = Array.from(document.querySelectorAll("#amenitiesPicker input:checked")).map(
        (cb) => cb.value
      );

      const city = document.getElementById("city").value;
      const payload = {
        title: document.getElementById("title").value.trim(),
        type: document.getElementById("type").value,
        city,
        district: city,
        location: document.getElementById("location").value.trim(),
        address: document.getElementById("address").value.trim(),
        price: Number(document.getElementById("price").value),
        deposit: Number(document.getElementById("deposit").value) || 0,
        electricityNote: document.getElementById("electricityNote").value.trim(),
        availableFrom: document.getElementById("availableFrom").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        bedrooms: Number(document.getElementById("bedrooms").value) || 1,
        bathrooms: Number(document.getElementById("bathrooms").value) || 1,
        floor: document.getElementById("floor").value.trim(),
        furnishing: document.getElementById("furnishing").value,
        tenantPref: document.getElementById("tenantPref").value,
        areaSqFt: Number(document.getElementById("areaSqFt").value) || null,
        description: document.getElementById("description").value.trim(),
        amenities,
        images: uploadedImages,
        image: uploadedImages[0] || undefined
      };

      try {
        const res = await GK.api("/api/properties", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        GK.toast("Property published successfully!", "success");
        setTimeout(() => {
          window.location.href = `room-details.html?id=${encodeURIComponent(res.property.id)}`;
        }, 700);
      } catch (err) {
        GK.toast(err.message, "error");
        btn.disabled = false;
        btn.textContent = "Publish Property";
      }
    });
  });

  function renderPreviews() {
    const strip = document.getElementById("imagePreviews");
    strip.innerHTML = uploadedImages
      .map(
        (url, idx) => `
      <div class="preview-item">
        <img src="${GK.escapeHtml(GK.resolveImage(url))}" alt="Preview ${idx + 1}">
        <button type="button" class="preview-remove" data-remove-idx="${idx}" title="Remove">×</button>
      </div>`
      )
      .join("");

    strip.querySelectorAll(".preview-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        uploadedImages.splice(Number(btn.dataset.removeIdx), 1);
        renderPreviews();
      });
    });
  }
})();
