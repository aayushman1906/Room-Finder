document.addEventListener("DOMContentLoaded", () => {
  const roleOptions = document.querySelectorAll("#rolePicker .role-option");

  const setRole = (role) => {
    roleOptions.forEach((opt) => {
      const match = opt.dataset.role === role;
      opt.classList.toggle("active", match);
      opt.querySelector("input").checked = match;
    });
  };

  const preRole = (new URLSearchParams(window.location.search).get("role") || "").toUpperCase();
  if (preRole === "OWNER" || preRole === "RENTER") setRole(preRole);

  roleOptions.forEach((opt) => opt.addEventListener("click", () => setRole(opt.dataset.role)));

  const form = document.getElementById("signupForm");
  const btn = document.getElementById("signupBtn");

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const role = document.querySelector('input[name="role"]:checked')?.value || "RENTER";

    if (password !== confirmPassword) {
      GK.toast("Passwords do not match.", "error");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Creating account...";

    try {
      const res = await GK.api("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, phone, password, role })
      });

      GK.setSession(res.token, res.user);
      GK.toast("Account created successfully!", "success");

      setTimeout(() => {
        window.location.href = res.user.role === "OWNER" ? "owner-dashboard.html" : "rooms.html";
      }, 600);
    } catch (err) {
      GK.toast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Create Account";
    }
  });
});
