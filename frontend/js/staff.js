// Trang quản trị / bác sĩ – dùng chung, phân quyền hiển thị theo vai trò
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const DAYS = [
    "Chủ nhật",
    "Thứ hai",
    "Thứ ba",
    "Thứ tư",
    "Thứ năm",
    "Thứ sáu",
    "Thứ bảy",
  ],
  SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const ROLE_VI = { patient: "Bệnh nhân", doctor: "Bác sĩ", admin: "Quản trị" };
const NAV = {
  admin: [
    ["overview", "dashboard", "Tổng quan"],
    ["appointments", "event_note", "Lịch hẹn"],
    ["users", "group", "Người dùng & phân quyền"],
    ["doctors", "stethoscope", "Bác sĩ & lịch làm việc"],
  ],
  doctor: [
    ["overview", "dashboard", "Tổng quan"],
    ["appointments", "event_note", "Lịch hẹn"],
    ["schedule", "schedule", "Lịch làm việc của tôi"],
  ],
};
let me,
  view = "overview",
  DOCS = [],
  USERS = [],
  MY = null,
  apptQ = "",
  userQ = "",
  mode = null,
  editId = null;
const sum = (sc) =>
  Object.keys(sc)
    .sort()
    .map((k) => `${SHORT[k]}: ${sc[k].length} khung`)
    .join(" · ") || "Chưa có lịch";
const open = (id) => $(id).classList.replace("hidden", "flex"),
  close = (id) => $(id).classList.replace("flex", "hidden");

/* ── Aside + chuyển mục ─────────────────────────────── */
function renderNav() {
  $("nav").innerHTML = NAV[me.role]
    .map(
      ([k, icon, label]) =>
        `<a href="#${k}" data-k="${k}" class="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold whitespace-nowrap"><span class="material-symbols-outlined">${icon}</span>${label}</a>`,
    )
    .join("");
}
function setView(v) {
  if (!NAV[me.role].some((n) => n[0] === v)) v = "overview";
  view = v;
  document
    .querySelectorAll("[data-view]")
    .forEach((s) => s.classList.toggle("hidden", s.dataset.view !== v));
  $("nav")
    .querySelectorAll("a")
    .forEach((a) => {
      const on = a.dataset.k === v;
      a.classList.toggle("bg-[#a9ece5]", on);
      a.classList.toggle("text-[#00535b]", on);
      a.classList.toggle("text-[#3e494a]", !on);
    });
  refresh(true);
}

/* ── Tự cập nhật khi có thay đổi từ bệnh nhân / bác sĩ / admin khác ── */
async function refresh(force) {
  if (
    !force &&
    (document.hidden ||
      !$("modal").classList.contains("hidden") ||
      !$("userModal").classList.contains("hidden") ||
      document.activeElement?.closest("tbody"))
  )
    return;
  try {
    if (view === "overview") await loadOverview();
    else if (view === "appointments") await loadAppts();
    else if (view === "users") await loadUsers();
    else if (view === "doctors") await loadDoctors();
    else if (view === "schedule") await loadMine();
    $("sync").textContent =
      "Tự động cập nhật · " + new Date().toLocaleTimeString("vi-VN");
  } catch (e) {
    if (e.status === 401) location.href = "homepage.html";
  } // tài khoản bị khóa/xóa hoặc hết phiên
}
setInterval(refresh, 8000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && me) refresh();
});

/* ── Tổng quan ──────────────────────────────────────── */
async function loadOverview() {
  let cards;
  if (me.role === "admin") {
    const s = await API.get("/api/admin/stats");
    cards = [
      ["Bệnh nhân", s.patients],
      ["Bác sĩ", s.doctors],
      ["Lịch sắp tới", s.upcoming],
      ["Lịch đã hủy", s.cancelled],
    ];
  } else {
    const l = await API.get("/api/appointments");
    cards = [
      ["Lịch sắp tới", l.filter((a) => a.status === "upcoming").length],
      ["Đã khám", l.filter((a) => a.raw === "past").length],
      [
        "Quá giờ, chưa hoàn thành",
        l.filter((a) => a.raw === "upcoming" && a.status === "past").length,
      ],
      ["Đã hủy", l.filter((a) => a.status === "cancelled").length],
    ];
  }
  $("stats").innerHTML = cards
    .map(
      ([l, n]) =>
        `<div class="card"><p class="text-sm text-[#3e494a]">${l}</p><p class="text-3xl font-extrabold text-[#00535b]">${n}</p></div>`,
    )
    .join("");
}

/* ── Lịch hẹn (3 vai trò; mã lịch hẹn ở cột cuối) ──── */
const STATUS = (a) =>
  a.status === "cancelled"
    ? ["Đã hủy", "bg-red-100 text-red-700"]
    : a.raw === "past"
      ? ["Đã khám", "bg-gray-200 text-gray-700"]
      : a.status === "past"
        ? ["Quá giờ", "bg-amber-100 text-amber-800"]
        : ["Sắp tới", "bg-[#a9ece5] text-[#00535b]"];
async function loadAppts() {
  const list = await API.get(
      "/api/appointments" + (apptQ ? "?q=" + encodeURIComponent(apptQ) : ""),
    ),
    adm = me.role === "admin";
  $("apptHead").innerHTML = [
    "Ngày",
    "Giờ",
    "Bệnh nhân",
    adm ? "Bác sĩ" : "Tình trạng",
    "Trạng thái",
    "Thao tác",
    "Mã lịch hẹn",
  ]
    .map((h) => `<th>${h}</th>`)
    .join("");
  $("appts").innerHTML =
    list
      .map((a) => {
        const [label, cls] = STATUS(a),
          acts = [];
        if (!adm && a.status !== "cancelled")
          acts.push(
            `<button class="link" onclick="rx('${a.id}')">Kê đơn</button>`,
          );
        if (!adm && a.raw === "upcoming")
          acts.push(
            `<button class="link" onclick="done('${a.id}')">Hoàn thành</button>`,
          );
        if (a.raw === "upcoming")
          acts.push(
            `<button class="text-red-600 font-semibold" onclick="cancelA('${a.id}')">Hủy</button>`,
          );
        return `<tr><td>${esc(a.date)}</td><td>${esc(a.time)}</td><td>${esc(a.patient)}</td><td>${esc(adm ? a.doctor : a.condition)}</td>
      <td><span class="text-xs font-semibold rounded-full px-3 py-1 ${cls}" title="${esc(a.cancelReason)}">${label}</span></td>
      <td class="whitespace-nowrap">${acts.join("")}</td><td class="font-mono text-xs">${esc(a.code)}</td></tr>`;
      })
      .join("") ||
    `<tr><td colspan="7">${apptQ ? "Không tìm thấy lịch hẹn nào" : "Chưa có lịch hẹn"}</td></tr>`;
}
async function rx(id) {
  const diagnosis = prompt("Chẩn đoán:");
  if (!diagnosis) return;
  const items = (
    prompt(
      "Thuốc (mỗi thuốc cách nhau dấu ;), ví dụ: Paracetamol 500mg x 10 viên; Vitamin C",
    ) || ""
  )
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  try {
    await API.post("/api/prescriptions", {
      appointmentId: id,
      diagnosis,
      items,
    });
    alert("Đã lưu đơn thuốc");
  } catch (e) {
    alert(e.message);
  }
}
async function done(id) {
  try {
    await API.patch(`/api/appointments/${id}/complete`);
    loadAppts();
  } catch (e) {
    alert(e.message);
  }
}
async function cancelA(id) {
  const reason = prompt("Lý do hủy lịch (bắt buộc, sẽ được lưu lại):");
  if (reason === null) return;
  try {
    await API.patch(`/api/appointments/${id}/cancel`, { reason });
    loadAppts();
  } catch (e) {
    alert(e.message);
  }
}
const doSearch = (inp, set, load) => {
  set(inp.value.trim());
  load();
};
$("apptBtn").onclick = () =>
  doSearch($("apptInput"), (v) => (apptQ = v), loadAppts);
$("apptInput").addEventListener(
  "keydown",
  (e) => e.key === "Enter" && $("apptBtn").click(),
);
$("apptInput").addEventListener("input", (e) => {
  if (!e.target.value) $("apptBtn").click();
});

/* ── Người dùng & phân quyền (admin) ────────────────── */
async function loadUsers() {
  USERS = await API.get(
    "/api/admin/users" + (userQ ? "?q=" + encodeURIComponent(userQ) : ""),
  );
  $("users").innerHTML =
    USERS.map((u) => {
      const self = u.id === me.id;
      return `<tr>
    <td class="font-mono text-xs">${esc(u.patientCode)}</td><td>${esc(u.fullname)}</td>
    <td>${esc(u.phone || "—")}<br><span class="text-xs text-[#6f797a]">${esc(u.email || "")}</span></td>
    <td><select ${self ? "disabled" : ""} onchange="upd(${u.id},{role:this.value})">${["patient", "doctor", "admin"].map((r) => `<option ${r === u.role ? "selected" : ""}>${r}</option>`).join("")}</select></td>
    <td><input type="checkbox" ${u.active ? "checked" : ""} ${self ? "disabled" : ""} onchange="upd(${u.id},{active:this.checked})"></td>
    <td class="whitespace-nowrap"><button class="link" onclick="viewUser(${u.id})">Xem</button>${self ? "" : `<button class="text-red-600 font-semibold" onclick="delUser(${u.id})">Xóa</button>`}</td></tr>`;
    }).join("") ||
    `<tr><td colspan="6">${userQ ? "Không tìm thấy tài khoản nào" : "Chưa có người dùng"}</td></tr>`;
}
async function upd(id, b) {
  try {
    await API.patch("/api/admin/users/" + id, b);
    loadUsers();
  } catch (e) {
    alert(e.message);
    loadUsers();
  }
}
async function delUser(id) {
  const u = USERS.find((x) => x.id === id);
  if (!u) return;
  if (
    !confirm(
      `Xóa tài khoản ${u.fullname} (${u.patientCode})?\n\n• Chưa có lịch sử khám: xóa hẳn.\n• Đã có lịch hẹn/đơn thuốc: tài khoản bị khóa và ẩn, lịch sử khám được giữ lại cho hóa đơn.\n• Các lịch sắp tới của tài khoản này sẽ bị hủy.`,
    )
  )
    return;
  try {
    const r = await API.req("DELETE", "/api/admin/users/" + id);
    alert(
      r.mode === "hard"
        ? "Đã xóa tài khoản."
        : "Tài khoản đã được khóa và ẩn (giữ lại lịch sử khám).",
    );
    loadUsers();
  } catch (e) {
    alert(e.message);
  }
}
function viewUser(id) {
  const u = USERS.find((x) => x.id === id);
  if (!u) return;
  const d = DOCS.find((x) => x.username === u.username);
  const row = (l, v) =>
    `<div class="flex justify-between gap-4 py-2 border-t text-sm"><span class="text-[#3e494a]">${l}</span><span class="font-semibold text-right break-all">${esc(v || "—")}</span></div>`;
  $("uBody").innerHTML =
    row("Mã ID", u.patientCode) +
    row("Họ tên", u.fullname) +
    row("Vai trò", ROLE_VI[u.role]) +
    (d ? row("Chuyên khoa", d.specialty) : "") +
    row("Tên đăng nhập", u.username) +
    row("Số điện thoại", u.phone) +
    row("Email", u.email) +
    row("Ngày sinh", u.dob) +
    row(
      "Liên hệ khẩn cấp",
      [u.emergencyName, u.emergencyRelation, u.emergencyPhone]
        .filter(Boolean)
        .join(" – "),
    ) +
    row("Số lịch hẹn", String(u.apptCount)) +
    row("Ngày tạo", (u.createdAt || "").slice(0, 16)) +
    row("Trạng thái", u.active ? "Đang hoạt động" : "Đã khóa");
  open("userModal");
}
const closeU = () => close("userModal");
$("userBtn").onclick = () =>
  doSearch($("userInput"), (v) => (userQ = v), loadUsers);
$("userInput").addEventListener(
  "keydown",
  (e) => e.key === "Enter" && $("userBtn").click(),
);
$("userInput").addEventListener("input", (e) => {
  if (!e.target.value) $("userBtn").click();
});

/* ── Bác sĩ & lịch làm việc ─────────────────────────── */
async function loadDoctors() {
  DOCS = await API.get("/api/admin/doctors");
  $("docs").innerHTML = DOCS.map(
    (
      d,
    ) => `<tr><td>${esc(d.id)}</td><td>${esc(d.name)}</td><td>${esc(d.specialty)}</td><td>${esc(d.username)}</td><td>${esc(sum(d.schedule))}</td>
    <td><input type="checkbox" ${d.active ? "checked" : ""} onchange="toggleDoc('${d.id}', this.checked)"></td>
    <td><button class="link" onclick="openM('edit', DOCS.find(x => x.id === '${d.id}'))">Sửa</button></td></tr>`,
  ).join("");
}
async function toggleDoc(id, active) {
  try {
    await API.put("/api/admin/doctors/" + id, { active });
  } catch (e) {
    alert(e.message);
    loadDoctors();
  }
}
async function loadMine() {
  MY = await API.get("/api/doctor/me");
  $("mySum").textContent = sum(MY.schedule);
}
function openM(m, d) {
  mode = m;
  editId = d && d.id;
  $("mTitle").textContent =
    m === "new"
      ? "Thêm bác sĩ"
      : m === "edit"
        ? "Sửa bác sĩ " + d.name
        : "Lịch làm việc của tôi";
  $("mInfo").classList.toggle("hidden", m === "doctor");
  $("mAcc").classList.toggle("hidden", m !== "new");
  $("fName").value = d ? d.name : "";
  $("fSpec").value = d ? d.specialty : "";
  $("fUser").value = "";
  $("fPass").value = "";
  $("mDays").innerHTML = [1, 2, 3, 4, 5, 6, 0]
    .map(
      (i) =>
        `<label class="flex items-center gap-2 text-sm"><span class="w-20">${DAYS[i]}</span><input data-dow="${i}" class="flex-1 border rounded-lg p-2" value="${esc(((d && d.schedule[i]) || []).join(", "))}"/></label>`,
    )
    .join("");
  $("mErr").textContent = "";
  open("modal");
}
const closeM = () => close("modal");
async function saveM() {
  const schedule = {};
  $("mDays")
    .querySelectorAll("input")
    .forEach((i) => {
      const v = i.value
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      if (v.length) schedule[i.dataset.dow] = v;
    });
  const info = {
    name: $("fName").value.trim(),
    specialty: $("fSpec").value.trim(),
    schedule,
  };
  try {
    if (mode === "new")
      await API.post("/api/admin/doctors", {
        ...info,
        username: $("fUser").value.trim(),
        password: $("fPass").value,
      });
    else if (mode === "edit")
      await API.put("/api/admin/doctors/" + editId, info);
    else await API.put("/api/doctor/schedule", { schedule });
    closeM();
    refresh(true);
  } catch (e) {
    $("mErr").textContent = e.message;
  }
}

/* ── Khởi động ──────────────────────────────────────── */
API.guard(["doctor", "admin"]).then(async (u) => {
  me = u;
  $("who").textContent = u.fullname;
  $("role").textContent = ROLE_VI[u.role];
  renderNav();
  if (u.role === "admin") await loadDoctors().catch(() => {});
  setView((location.hash || "#overview").slice(1));
});
window.addEventListener(
  "hashchange",
  () => me && setView(location.hash.slice(1)),
);
