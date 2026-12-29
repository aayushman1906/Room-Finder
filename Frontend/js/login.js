document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  const emailEl = document.getElementById("email");
  const passEl = document.getElementById("password");
  const btn = document.getElementById("loginBtn");

  document.getElementById("demoOwnerBtn")?.addEventListener("click", () => {
    emailEl.value = "ram.owner@gharkhoji.np";
    passEl.value = "Demo@1234";
    form.requestSubmit();
  });

  document.getElementById("demoRenterBtn")?.addEventListener("click", () => {
    emailEl.value = "aayush.renter@gharkhoji.np";
    passEl.value = "Demo@1234";
    form.requestSubmit();
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    btn.disabled = true;
    btn.textContent = "Logging in...";

    try {
      const res = await GK.api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: emailEl.value.trim(),
          password: passEl.value
        })
      });

      GK.setSession(res.token, res.user);
      GK.toast(`Welcome back, ${res.user.name.split(" ")[0]}!`, "success");

      const next = new URLSearchParams(window.location.search).get("next");
      setTimeout(() => {
        if (next && !next.startsWith("http")) {
          window.location.href = next;
        } else if (res.user.role === "OWNER") {
          window.location.href = "owner-dashboard.html";
        } else {
          window.location.href = "rooms.html";
        }
      }, 500);
    } catch (err) {
      GK.toast(err.message, "error");
      btn.disabled = false;
      btn.textContent = "Log In";
    }
  });
});
