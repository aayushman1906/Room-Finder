document.addEventListener("DOMContentLoaded", async () => {
  const user = GK.requireAuth();
  if (!user) return;

  const populate = (u) => {
    document.getElementById("pAvatar").textContent = (u.name || "U").charAt(0).toUpperCase();
    document.getElementById("pDisplayName").textContent = u.name;
    document.getElementById("pDisplayEmail").textContent = u.email;
    document.getElementById("pName").value = u.name || "";
    document.getElementById("pPhone").value = u.phone || "";
    document.getElementById("pRole").value = u.role === "OWNER" ? "OWNER" : "RENTER";
    document.getElementById("pBio").value = u.bio || "";
  };

  populate(user);

  try {
    const res = await GK.api("/api/auth/me");
    if (res.user) {
      GK.setSession(null, res.user);
      populate(res.user);
    }
  } catch {
    // ignore
  }

  document.getElementById("profileForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("saveProfileBtn");
    btn.disabled = true;
    btn.textContent = "Saving...";

    const payload = {
      name: document.getElementById("pName").value.trim(),
      phone: document.getElementById("pPhone").value.trim(),
      role: document.getElementById("pRole").value,
      bio: document.getElementById("pBio").value.trim()
    };

    const currentPassword = document.getElementById("pCurrentPassword").value;
    const newPassword = document.getElementById("pNewPassword").value;
    if (newPassword) {
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    try {
      const res = await GK.api("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      GK.setSession(res.token, res.user);
      populate(res.user);
      document.getElementById("pCurrentPassword").value = "";
      document.getElementById("pNewPassword").value = "";
      GK.refreshNavbar();
      GK.toast("Profile updated successfully!", "success");
    } catch (err) {
      GK.toast(err.message, "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Save Changes";
    }
  });
});
