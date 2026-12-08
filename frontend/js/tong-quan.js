// Trang Tổng quan của bệnh nhân – dữ liệu lấy từ /api/me, /api/appointments, /api/prescriptions
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const MONTH_VI = [
  "tháng 1",
  "tháng 2",
  "tháng 3",
  "tháng 4",
  "tháng 5",
  "tháng 6",
  "tháng 7",
  "tháng 8",
  "tháng 9",
  "tháng 10",
  "tháng 11",
  "tháng 12",
];
const DOW_VI = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];
const parse = (d) => new Date(d + "T00:00:00");
const fmtFull = (d) => {
  const x = parse(d);
  return `${DOW_VI[x.getDay()]}, ${x.getDate()} ${MONTH_VI[x.getMonth()]}, ${x.getFullYear()}`;
};
const initials = (n) => {
  const p = String(n || "")
    .replace(/^(ThS\.)?BS\.\s*/, "")
    .trim()
    .split(/\s+/);
  return (
    p.length > 1 ? p[0][0] + p[p.length - 1][0] : (p[0] || "?")[0]
  ).toUpperCase();
};
const when = (a) => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const d = Math.round((parse(a.date) - t) / 864e5);
  return d === 0
    ? "Hôm nay"
    : d === 1
      ? "Ngày mai"
      : d > 1
        ? `Còn ${d} ngày`
        : "";
};
let user = null;

function dateBlock(a, big) {
  const x = parse(a.date),
    m = "T." + (x.getMonth() + 1);
  return `<div class="shrink-0 ${big ? "w-24 py-4" : "w-16 py-2"} rounded-xl btn-primary-gradient text-on-primary flex flex-col items-center justify-center">
    <span class="${big ? "text-4xl" : "text-2xl"} font-headline font-extrabold leading-none">${x.getDate()}</span><span class="text-xs mt-1 tracking-wider">${m}</span></div>`;
}
function renderStats(all, rx) {
  const n = (s) => all.filter((a) => a.status === s).length;
  const cards = [
    [
      "Lịch sắp tới",
      n("upcoming"),
      "event_upcoming",
      "bg-primary-fixed text-primary",
    ],
    [
      "Đã qua",
      n("past"),
      "history",
      "bg-secondary-container text-on-secondary-container",
    ],
    [
      "Đã hủy",
      n("cancelled"),
      "event_busy",
      "bg-error-container text-on-error-container",
    ],
    [
      "Đơn thuốc",
      rx.length,
      "prescriptions",
      "bg-tertiary-fixed text-tertiary",
    ],
  ];
  $("stats").innerHTML = cards
    .map(
      ([
        l,
        v,
        ic,
        cl,
      ]) => `<div class="rounded-xl bg-surface-container-lowest p-5 border border-outline-variant/30 shadow-sm">
    <span class="w-10 h-10 rounded-full ${cl} flex items-center justify-center mb-3"><span class="material-symbols-outlined">${ic}</span></span>
    <p class="text-3xl font-headline font-extrabold text-on-surface">${v}</p><p class="text-sm text-on-surface-variant">${l}</p></div>`,
    )
    .join("");
}
function renderUpcoming(all) {
  const up = all
    .filter((a) => a.status === "upcoming")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (!up.length) {
    $("nextBox").innerHTML =
      `<div class="rounded-xl bg-surface-container-lowest border border-dashed border-outline-variant p-10 text-center">
      <span class="material-symbols-outlined text-5xl text-outline">event_note</span>
      <h4 class="font-headline font-bold text-lg mt-3">Chưa có lịch khám sắp tới</h4>
      <p class="text-sm text-on-surface-variant mt-1">Đặt lịch ngay để được bác sĩ chăm sóc sức khỏe cho bạn.</p>
      <a href="booking.html" class="inline-block mt-5 btn-primary-gradient text-on-primary font-semibold rounded-full px-7 py-3">Đặt lịch khám</a></div>`;
    $("upList").innerHTML = "";
    return;
  }
  const a = up[0];
  $("nextBox").innerHTML =
    `<div class="rounded-xl bg-surface-container-lowest p-6 shadow-sm border border-outline-variant/30">
    <div class="flex items-center justify-between mb-4"><span class="text-xs font-bold uppercase tracking-widest text-secondary">Lịch khám tiếp theo</span>
      <span class="text-xs font-semibold bg-secondary-container text-on-secondary-container rounded-full px-3 py-1">${esc(when(a))}</span></div>
    <div class="flex flex-col sm:flex-row gap-5">${dateBlock(a, true)}
      <div class="flex-1 space-y-1">
        <h4 class="font-headline font-bold text-xl">${esc(a.doctor)}</h4>
        <p class="text-sm text-on-surface-variant">${esc(a.specialty)} • ${esc(a.location || "Phòng khám")}</p>
        <p class="flex items-center gap-2 text-sm text-on-surface-variant pt-1"><span class="material-symbols-outlined text-base">schedule</span>${esc(a.time)} – ${esc(fmtFull(a.date))}</p>
        <p class="flex items-center gap-2 text-sm text-on-surface-variant"><span class="material-symbols-outlined text-base">tag</span>Mã lịch hẹn: <b class="font-mono text-on-surface">${esc(a.code)}</b></p>
      </div></div>
    <div class="mt-5"><a href="lich-kham.html" class="inline-flex items-center gap-2 text-primary font-semibold hover:underline">Xem chi tiết hoặc hủy lịch<span class="material-symbols-outlined text-base">arrow_forward</span></a></div></div>`;
  $("upList").innerHTML = up
    .slice(1, 4)
    .map(
      (
        b,
      ) => `<div class="flex items-center gap-4 rounded-xl bg-surface-container-lowest p-4 border border-outline-variant/30">${dateBlock(b, false)}
    <div class="flex-1 min-w-0"><p class="font-semibold truncate">${esc(b.doctor)}</p><p class="text-sm text-on-surface-variant truncate">${esc(b.specialty)} • ${esc(b.time)}</p></div>
    <span class="hidden sm:block text-xs font-mono text-outline">${esc(b.code)}</span></div>`,
    )
    .join("");
}
function renderRx(rx) {
  if (!rx.length) {
    $("rxBox").innerHTML =
      `<div class="text-center py-4"><span class="material-symbols-outlined text-4xl text-outline">prescriptions</span><p class="text-sm text-on-surface-variant mt-2">Chưa có đơn thuốc nào. Đơn thuốc sẽ xuất hiện sau khi bác sĩ kê đơn.</p></div>`;
    return;
  }
  $("rxBox").innerHTML = rx
    .slice(0, 3)
    .map((p) => {
      const items = (p.items || []).map((i) => String(i.drug_name ?? i)),
        shown = items.slice(0, 3);
      return `<div class="rounded-lg bg-surface-container-low p-4"><div class="flex items-center justify-between text-xs text-on-surface-variant"><span>${esc(fmtFull((p.created_at || "").slice(0, 10)))}</span><span>${esc(p.doctor_name)}</span></div>
      ${p.diagnosis ? `<p class="font-semibold mt-1">${esc(p.diagnosis)}</p>` : ""}
      <div class="flex flex-wrap gap-2 mt-2">${shown.map((i) => `<span class="text-xs bg-secondary-container text-on-secondary-container rounded-full px-3 py-1">${esc(i)}</span>`).join("")}${items.length > 3 ? `<span class="text-xs text-outline px-1 py-1">+${items.length - 3} thuốc</span>` : ""}</div></div>`;
    })
    .join("");
}
function renderProfile(u) {
  const F = [
    ["fullname", "họ tên"],
    ["phone", "số điện thoại"],
    ["email", "email"],
    ["dob", "ngày sinh"],
    ["emergencyName", "người liên hệ khẩn cấp"],
    ["emergencyPhone", "SĐT liên hệ khẩn cấp"],
  ];
  const miss = F.filter(([k]) => !u[k]),
    pct = Math.round(((F.length - miss.length) / F.length) * 100);
  $("profPct").textContent = pct + "%";
  $("profBar").style.width = pct + "%";
  $("profMsg").innerHTML = miss.length
    ? `Còn thiếu: ${esc(miss.map((m) => m[1]).join(", "))}. <a href="patient-info.html" class="font-semibold text-primary hover:underline">Cập nhật hồ sơ</a>`
    : '<span class="flex items-center gap-2 text-primary font-semibold"><span class="material-symbols-outlined fill-icon">check_circle</span>Hồ sơ của bạn đã đầy đủ</span>';
}
async function load() {
  try {
    const [me, all, rx] = await Promise.all([
      API.get("/api/me"),
      API.get("/api/appointments"),
      API.get("/api/prescriptions"),
    ]);
    user = me.user;
    $("heroName").textContent = user.fullname || "bạn";
    $("heroCode").textContent = user.patientCode || user.username;
    $("avatar").textContent = initials(user.fullname);
    const t = new Date();
    $("heroDate").textContent = fmtFull(
      `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`,
    );
    renderStats(all, rx);
    renderUpcoming(all);
    renderRx(rx);
    renderProfile(user);
    $("syncAt").textContent =
      "Tự động cập nhật · " + new Date().toLocaleTimeString("vi-VN");
  } catch (e) {
    if (e.status === 401) location.href = "homepage.html";
  }
}
API.guard(["patient"]).then(load);
setInterval(() => {
  if (!document.hidden) load();
}, 10000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && user) load();
});
