API.guard(["patient"]);

let _cache = [];

/** Fetch all appointments from storage */
function db_getAll() {
  return _cache;
}

/** Soft-delete: mark appointment as cancelled */
function db_cancel(id) {
  const a = _cache.find((x) => x.id === id);
  if (a) a.status = "cancelled";
  API.patch("/api/appointments/" + id + "/cancel").catch((e) => {
    alert(e.message);
    load();
  });
}

const MONTH_VI = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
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
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return `${d.getDate()} ${MONTH_VI[d.getMonth()].toLowerCase()}, ${d.getFullYear()}`;
}

function formatDateFull(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr + "T00:00:00");
  return `${DOW_VI[d.getDay()]}, ${d.getDate()} ${MONTH_VI[d.getMonth()]} ${d.getFullYear()}`;
}

function getDay(dateStr) {
  if (!dateStr) return "--";
  return new Date(dateStr + "T00:00:00").getDate();
}

function getMonthLabel(dateStr) {
  if (!dateStr) return "---";
  const d = new Date(dateStr + "T00:00:00");
  return `${MONTH_VI[d.getMonth()].toUpperCase().replace("THÁNG ", "T.")}`;
}

function initials(name) {
  if (!name) return "?";
  const parts = name.replace(/^BS\.\s*/, "").split(" ");
  return parts.length >= 2
    ? parts[0][0] + parts[parts.length - 1][0]
    : parts[0][0];
}

/* ═══════════════════════════════════════════════════════════
   RENDER
════════════════════════════════════════════════════════════ */

function renderCard(appt) {
  const isPast = appt.status === "past";
  const isCancelled = appt.status === "cancelled";

  let badgeHtml = "";
  if (appt.status === "upcoming")
    badgeHtml = '<span class="badge badge-upcoming">Sắp tới</span>';
  if (appt.status === "past")
    badgeHtml = '<span class="badge badge-past">Đã qua</span>';
  if (appt.status === "cancelled")
    badgeHtml = '<span class="badge badge-cancelled">Đã hủy</span>';

  const cancelBtn =
    !isPast && !isCancelled
      ? `<button class="btn-cancel" onclick="openCancelModal('${appt.id}')">Hủy lịch</button>`
      : "";

  return `
  <div class="appt-card" id="card-${appt.id}">
    <div class="date-block">
      <span class="date-day">${getDay(appt.date)}</span>
      <span class="date-month">${getMonthLabel(appt.date)}</span>
    </div>
    <div class="doctor-initials">${initials(appt.doctor)}</div>
    <div class="appt-info">
        <div class="appt-doctor">${esc(appt.doctor) || "Chưa chọn bác sĩ"}</div>
        <div class="appt-specialty">${esc(appt.specialty)} • ${esc(appt.location) || "Phòng khám"}</div>
        <div class="appt-time">
        <span class="material-symbols-outlined">schedule</span>
        ${appt.time || "--:--"} – ${formatDateFull(appt.date)}
      </div>
      <div style="font-size:12px;opacity:.7;margin-top:4px">Mã lịch hẹn: ${esc(appt.code)}</div>
    </div>
    <div class="appt-actions">
      ${badgeHtml}
      <div class="action-btns">
        ${cancelBtn}
        <button class="btn-detail" onclick="openDetailModal('${appt.id}')">Xem chi tiết</button>
      </div>
    </div>
  </div>`;
}

function emptyState(icon, title, desc) {
  return `
  <div class="empty-state">
    <div class="empty-icon"><span class="material-symbols-outlined">${icon}</span></div>
    <h4>${title}</h4>
    <p>${desc}</p>
  </div>`;
}

function renderAll() {
  const all = db_getAll();
  const upcoming = all.filter((a) => a.status === "upcoming");
  const past = all.filter((a) => a.status === "past");
  const cancelled = all.filter((a) => a.status === "cancelled");

  document.getElementById("list-upcoming").innerHTML = upcoming.length
    ? upcoming.map(renderCard).join("")
    : emptyState(
        "event_note",
        "Chưa có lịch hẹn sắp tới",
        "Bạn chưa có lịch khám nào. Hãy đặt lịch ngay để được chăm sóc sức khỏe tốt hơn.",
      );

  document.getElementById("list-past").innerHTML = past.length
    ? past.map(renderCard).join("")
    : emptyState(
        "history",
        "Không có lịch sử khám",
        "Các lịch khám đã qua sẽ xuất hiện tại đây.",
      );

  document.getElementById("list-cancelled").innerHTML = cancelled.length
    ? cancelled.map(renderCard).join("")
    : emptyState(
        "event_busy",
        "Bạn không có lịch hẹn nào đã hủy",
        "Mọi lịch khám bạn đã hủy trong quá khứ sẽ được liệt kê tại đây để tiện theo dõi.",
      );
}

/* ═══════════════════════════════════════════════════════════
   TAB SWITCHING
════════════════════════════════════════════════════════════ */

function switchTab(name, btn) {
  document
    .querySelectorAll(".tab-btn")
    .forEach((b) => b.classList.remove("active"));
  document
    .querySelectorAll(".tab-panel")
    .forEach((p) => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("tab-" + name).classList.add("active");
}

/* ═══════════════════════════════════════════════════════════
   DETAIL MODAL
════════════════════════════════════════════════════════════ */

function detailRow(icon, label, value) {
  return `
  <div class="detail-row">
    <div class="detail-row-icon"><span class="material-symbols-outlined">${icon}</span></div>
    <div>
      <div class="detail-label">${label}</div>
      <div class="detail-value">${esc(value) || "—"}</div>
    </div>
  </div>`;
}

function openDetailModal(id) {
  const appt = db_getAll().find((a) => a.id === id);
  if (!appt) return;

  const html = `
    ${detailRow("category", "Chuyên khoa", appt.specialty)}
    ${detailRow("person", "Bác sĩ", appt.doctor)}
    ${detailRow("calendar_month", "Ngày khám", formatDateFull(appt.date))}
    ${detailRow("schedule", "Giờ khám", appt.time)}
    ${detailRow("location_on", "Địa điểm", appt.location || "Phòng khám")}
    ${detailRow("clinical_notes", "Triệu chứng", appt.condition || "Không có mô tả")}
    ${detailRow("payments", "Phí dự kiến", appt.fee || "300.000đ")}
    ${detailRow("credit_card", "Thanh toán", appt.payment || "Thanh toán tại quầy")}
    ${detailRow("tag", "Mã lịch hẹn", appt.code)}
  `;

  document.getElementById("modal-detail-content").innerHTML = html;
  document.getElementById("modal-detail").classList.add("open");
}

/* ═══════════════════════════════════════════════════════════
   CANCEL MODAL
════════════════════════════════════════════════════════════ */

let _pendingCancelId = null;

function openCancelModal(id) {
  _pendingCancelId = id;
  document.getElementById("modal-cancel").classList.add("open");
}

document
  .getElementById("btn-confirm-cancel-action")
  .addEventListener("click", () => {
    if (!_pendingCancelId) return;
    db_cancel(_pendingCancelId);
    closeModal("modal-cancel");
    renderAll();
    showToast("Lịch hẹn đã được hủy thành công.");
    _pendingCancelId = null;
  });

/* ═══════════════════════════════════════════════════════════
   MODAL HELPERS
════════════════════════════════════════════════════════════ */

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
}

function closeDetailIfBackground(event) {
  if (event.target === event.currentTarget) {
    event.currentTarget.classList.remove("open");
  }
}

/* ═══════════════════════════════════════════════════════════
   TOAST
════════════════════════════════════════════════════════════ */

let _toastTimer;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

/* ═══════════════════════════════════════════════════════════
   KEYBOARD: close modals on Esc
════════════════════════════════════════════════════════════ */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal("modal-detail");
    closeModal("modal-cancel");
  }
});

/* ═══════════════════════════════════════════════════════════
   INIT
════════════════════════════════════════════════════════════ */
function load() {
  return API.get("/api/appointments")
    .then((l) => {
      _cache = l;
      renderAll();
    })
    .catch((e) => {
      if (e.status === 401) location.href = "homepage.html";
    });
}
load();
setInterval(() => {
  const open = ["modal-detail", "modal-cancel"].some((id) =>
    document.getElementById(id).classList.contains("open"),
  );
  if (!document.hidden && !open) load();
}, 10000);
