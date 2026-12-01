// Lớp gọi API dùng chung cho mọi trang
const API = {
  async req(method, url, body) {
    const r = await fetch(url, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok)
      throw Object.assign(new Error(d.error || "Có lỗi xảy ra"), {
        status: r.status,
      });
    return d;
  },
  get: (u) => API.req("GET", u),
  post: (u, b) => API.req("POST", u, b || {}),
  put: (u, b) => API.req("PUT", u, b),
  patch: (u, b) => API.req("PATCH", u, b || {}),
  home: (role) => (role === "patient" ? "lich-kham.html" : "staff.html"),
  // Chặn truy cập nếu chưa đăng nhập / sai vai trò
  async guard(roles) {
    try {
      const { user } = await API.get("/api/me");
      if (roles && !roles.includes(user.role)) {
        location.replace(API.home(user.role));
        return new Promise(() => {});
      }
      return user;
    } catch {
      location.replace("homepage.html");
      return new Promise(() => {});
    }
  },
  async logout() {
    try {
      await API.post("/api/auth/logout");
    } finally {
      location.href = "homepage.html";
    }
  },
};
