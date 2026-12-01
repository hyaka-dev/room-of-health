function toggleModal() {
  const modal = document.getElementById("registerModal");
  if (modal.classList.contains("hidden")) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
  } else {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "auto";
  }
}

// modal đăng nhập
function toggleModal2() {
  const modal = document.getElementById("loginButton");
  if (modal.classList.contains("hidden")) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
  } else {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "auto";
  }
}

// nhấp ẩn/ hiện
function togglePassword(inputId, icon) {
  const input = document.getElementById(inputId);
  if (input.type === "password") {
    input.type = "text"; // hiện chữ
    icon.textContent = "visibility"; // đổi icon → mắt mở
  } else {
    input.type = "password"; // ẩn chữ
    icon.textContent = "visibility_off"; // đổi icon → mắt gạch
  }
}

(function () {
  const $ = (id) => document.getElementById(id);
  function hook(modalId, path, getBody) {
    const btn = $(modalId).querySelector("button.w-full");
    const err = document.createElement("p");
    err.className = "text-sm text-red-600 text-center";
    btn.before(err);
    btn.addEventListener("click", async () => {
      err.textContent = "";
      try {
        const { user } = await API.post(path, getBody());
        location.href = API.home(user.role);
      } catch (e) {
        err.textContent = e.message;
      }
    });
  }
  hook("registerModal", "/api/auth/register", () => ({
    fullname: $("reg-fullname").value,
    dob: $("reg-dob").value,
    phone: $("reg-phone").value,
    email: $("reg-email").value,
    password: $("register-password").value,
  }));
  hook("loginButton", "/api/auth/login", () => ({
    identifier: $("login-id").value,
    password: $("login-password").value,
  }));
})();
