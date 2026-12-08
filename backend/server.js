// ROOM of HEALTH – backend không phụ thuộc thư viện ngoài (Node >= 22.13)
const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const PORT = process.env.PORT || 3000,
  ROOT = __dirname,
  PUB = path.join(ROOT, "..", "frontend");
fs.mkdirSync(path.join(ROOT, "data"), { recursive: true });
const SF = path.join(ROOT, "data", ".secret");
const SECRET =
  process.env.SECRET ||
  (fs.existsSync(SF)
    ? fs.readFileSync(SF, "utf8")
    : (() => {
        const s = crypto.randomBytes(32).toString("hex");
        fs.writeFileSync(SF, s);
        return s;
      })());
const db = new DatabaseSync(path.join(ROOT, "data", "roh.db"));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, email TEXT, phone TEXT, fullname TEXT, dob TEXT,
  emergency_name TEXT, emergency_relation TEXT, emergency_phone TEXT, pw TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'patient' CHECK(role IN('patient','doctor','admin')),
  active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS doctors(id TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id), name TEXT, specialty TEXT, rating REAL DEFAULT 5, reviews INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS schedules(doctor_id TEXT REFERENCES doctors(id), dow INTEGER, slots TEXT, PRIMARY KEY(doctor_id,dow));
CREATE TABLE IF NOT EXISTS appointments(id TEXT PRIMARY KEY, patient_id INTEGER REFERENCES users(id), doctor_id TEXT REFERENCES doctors(id),
  specialty TEXT, specialty_icon TEXT, condition TEXT, date TEXT, time TEXT, status TEXT DEFAULT 'upcoming' CHECK(status IN('upcoming','past','cancelled')),
  fee TEXT DEFAULT '300.000đ', location TEXT DEFAULT 'Cơ sở 1 – Quận 1', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS prescriptions(id INTEGER PRIMARY KEY, appointment_id TEXT REFERENCES appointments(id), patient_id INTEGER, doctor_id TEXT,
  diagnosis TEXT, items TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);

try {
  db.exec("ALTER TABLE doctors ADD COLUMN active INTEGER DEFAULT 1");
} catch {}
try {
  db.exec("ALTER TABLE users ADD COLUMN patient_code TEXT");
} catch {}
db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_patient_code ON users(patient_code)",
);
const makeCode = (id, role = "patient") =>
  (({ patient: "BN", doctor: "BS", admin: "QT" })[role] || "BN") +
  String(id).padStart(6, "0");
for (const sql of [
  "ALTER TABLE users ADD COLUMN deleted INTEGER DEFAULT 0",
  "ALTER TABLE appointments ADD COLUMN code TEXT",
  "ALTER TABLE appointments ADD COLUMN cancel_reason TEXT",
  "ALTER TABLE appointments ADD COLUMN cancelled_by TEXT",
]) {
  try {
    db.exec(sql);
  } catch {}
}
db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_appt_code ON appointments(code)",
);
db.exec(
  "UPDATE appointments SET code='LH'||printf('%06d', rowid) WHERE code IS NULL",
); // mã buổi khám, dùng cho hóa đơn

// ── bảo mật ─────────────────────────────────────────────
const hash = (p, salt = crypto.randomBytes(16).toString("hex")) =>
  salt + ":" + crypto.scryptSync(p, salt, 64).toString("hex");
const verify = (p, h) => {
  const [s, k] = String(h).split(":");
  if (!s || !k) return false;
  return crypto.timingSafeEqual(
    Buffer.from(k, "hex"),
    crypto.scryptSync(p, s, 64),
  );
};
const sign = (u) => {
  const b = Buffer.from(
    JSON.stringify({ id: u.id, exp: Date.now() + 7 * 864e5 }),
  ).toString("base64url");
  return (
    b + "." + crypto.createHmac("sha256", SECRET).update(b).digest("base64url")
  );
};
const unsign = (t) => {
  try {
    const [b, s] = t.split(".");
    if (s !== crypto.createHmac("sha256", SECRET).update(b).digest("base64url"))
      return null;
    const p = JSON.parse(Buffer.from(b, "base64url"));
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
};
const pub = (u) =>
  u && {
    id: u.id,
    username: u.username,
    patientCode: u.patient_code,
    email: u.email,
    phone: u.phone,
    fullname: u.fullname,
    dob: u.dob,
    role: u.role,
    emergencyName: u.emergency_name,
    emergencyRelation: u.emergency_relation,
    emergencyPhone: u.emergency_phone,
  };

// ── seed ────────────────────────────────────────────────
if (!db.prepare("SELECT 1 FROM users").get()) {
  const mk = (un, name, role, pw, email) =>
    Number(
      db
        .prepare(
          "INSERT INTO users(username,fullname,role,pw,email) VALUES(?,?,?,?,?)",
        )
        .run(un, name, role, hash(pw), email).lastInsertRowid,
    );
  mk("admin", "Quản trị viên", "admin", "Admin@123", "admin@roh.vn");
  mk("benhnhan", "Nguyễn Văn A", "patient", "Patient@123", "a@gmail.com");
  const D = [
    [
      "d1",
      "BS. Nguyễn Minh Anh",
      "Tim mạch",
      4.9,
      120,
      {
        1: ["08:00", "09:00", "10:00", "14:00", "15:00"],
        3: ["08:00", "09:30", "11:00", "14:00"],
        6: ["08:00", "09:00", "10:00"],
      },
    ],
    [
      "d2",
      "ThS.BS. Trần Hoàng Nam",
      "Nội tổng quát",
      4.7,
      85,
      {
        1: ["08:30", "10:30", "13:30", "16:00"],
        4: ["08:00", "10:00", "13:00", "15:00"],
      },
    ],
    [
      "d3",
      "BS. Lê Thị Hương",
      "Da liễu",
      4.8,
      97,
      {
        2: ["09:00", "10:00", "11:00", "14:30", "15:30"],
        5: ["08:00", "09:00", "10:30", "13:30"],
      },
    ],
    [
      "d4",
      "ThS.BS. Phạm Hùng",
      "Nhi khoa",
      4.9,
      140,
      {
        3: ["08:30", "09:30", "13:00", "14:30", "16:00"],
        5: ["08:30", "11:00", "14:00", "16:00"],
      },
    ],
    [
      "d5",
      "BS. Võ Thanh Tâm",
      "Tai Mũi Họng",
      4.6,
      63,
      { 4: ["09:00", "10:30", "14:00", "15:30"], 6: ["08:30", "10:00"] },
    ],
  ];
  D.forEach(([id, name, sp, r, rv, sc]) => {
    const uid = mk("bs_" + id, name, "doctor", "Doctor@123", id + "@roh.vn");
    db.prepare(
      "INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES(?,?,?,?,?,?)",
    ).run(id, uid, name, sp, r, rv);
    for (const [dow, sl] of Object.entries(sc))
      db.prepare("INSERT INTO schedules VALUES(?,?,?)").run(
        id,
        +dow,
        JSON.stringify(sl),
      );
  });
}

// Cấp mã ID cho bệnh nhân chưa có; tài khoản cũ dùng SĐT làm tên đăng nhập được đổi sang mã (SĐT vẫn đăng nhập được)
db.prepare(
  "SELECT id,username,phone,role FROM users WHERE patient_code IS NULL",
)
  .all()
  .forEach((x) => {
    const c = makeCode(x.id, x.role);
    db.prepare("UPDATE users SET patient_code=?,username=? WHERE id=?").run(
      c,
      x.role === "patient" && x.phone && x.username === x.phone
        ? c
        : x.username,
      x.id,
    );
  });

// ── tiện ích HTTP ───────────────────────────────────────
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};
const send = (res, code, obj, h = {}) => {
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    ...h,
  });
  res.end(JSON.stringify(obj));
};
const body = (req) =>
  new Promise((r) => {
    let d = "";
    req.on("data", (c) => {
      d += c;
      if (d.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try {
        r(JSON.parse(d || "{}"));
      } catch {
        r({});
      }
    });
  });
const cookie = (res, t, age) => ({
  "Set-Cookie": `roh_token=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}`,
});
const fail = (c, m) => Object.assign(new Error(m), { code: c });
const getUser = (req) => {
  const m = /roh_token=([^;]+)/.exec(req.headers.cookie || "");
  const p = m && unsign(m[1]);
  return p
    ? db.prepare("SELECT * FROM users WHERE id=? AND active=1").get(p.id)
    : null;
};
const need = (u, ...roles) => {
  if (!u) throw fail(401, "Chưa đăng nhập");
  if (roles.length && !roles.includes(u.role))
    throw fail(403, "Không đủ quyền truy cập");
  return u;
};
const attempts = new Map(); // chống dò mật khẩu
const apptOut = (a) => {
  const past =
    a.status === "upcoming" && new Date(`${a.date}T${a.time}:00`) < new Date();
  return {
    id: a.id,
    code: a.code,
    cancelReason: a.cancel_reason,
    cancelledBy: a.cancelled_by,
    raw: a.status,
    status: past ? "past" : a.status,
    specialty: a.specialty,
    specialtyIcon: a.specialty_icon,
    condition: a.condition,
    doctor: a.doctor_name,
    doctorId: a.doctor_id,
    patient: a.patient_name,
    patientId: a.patient_id,
    date: a.date,
    time: a.time,
    location: a.location,
    fee: a.fee,
    payment: "Thanh toán tại quầy",
    createdAt: a.created_at,
  };
};
const APPT = `SELECT a.*, d.name doctor_name, u.fullname patient_name FROM appointments a JOIN doctors d ON d.id=a.doctor_id JOIN users u ON u.id=a.patient_id`;

// ── API ────────────────────────────────────────────────
const normPhone = (x) =>
  String(x || "")
    .replace(/[\s.\-]/g, "")
    .replace(/^\+?84/, "0");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const cleanSchedule = (sc) => {
  const out = {};
  for (const [k, v] of Object.entries(sc || {})) {
    const d = Number(k);
    if (!Number.isInteger(d) || d < 0 || d > 6)
      throw fail(400, "Thứ không hợp lệ");
    const sl = [
      ...new Set((Array.isArray(v) ? v : []).map((x) => String(x).trim())),
    ].sort();
    if (sl.some((t) => !TIME.test(t)))
      throw fail(400, "Giờ khám phải có dạng HH:MM, ví dụ 08:30");
    if (sl.length) out[d] = sl;
  }
  return out;
};
const setSchedule = (id, sc) => {
  sc = cleanSchedule(sc);
  db.prepare("DELETE FROM schedules WHERE doctor_id=?").run(id);
  for (const [d, sl] of Object.entries(sc))
    db.prepare("INSERT INTO schedules VALUES(?,?,?)").run(
      id,
      +d,
      JSON.stringify(sl),
    );
};
const docOut = (d) => {
  const schedule = {};
  for (const s of db
    .prepare("SELECT dow,slots FROM schedules WHERE doctor_id=?")
    .all(d.id))
    schedule[s.dow] = JSON.parse(s.slots);
  return {
    id: d.id,
    name: d.name,
    specialty: d.specialty,
    active: !!d.active,
    username: d.username,
    schedule,
  };
};
// Đảm bảo tài khoản vai trò bác sĩ luôn có hồ sơ trong bảng doctors
const ensureDoctor = (uid, reactivate) => {
  const ex = db.prepare("SELECT id FROM doctors WHERE user_id=?").get(uid);
  if (ex) {
    if (reactivate)
      db.prepare("UPDATE doctors SET active=1 WHERE id=?").run(ex.id);
    return;
  }
  const us = db.prepare("SELECT fullname FROM users WHERE id=?").get(uid);
  const nid =
    "d" +
    ((db
      .prepare("SELECT MAX(CAST(SUBSTR(id,2) AS INTEGER)) m FROM doctors")
      .get().m || 0) +
      1);
  db.prepare(
    "INSERT INTO doctors(id,user_id,name,specialty) VALUES(?,?,?,?)",
  ).run(nid, uid, us.fullname || "Bác sĩ", "Chưa phân khoa");
};
db.prepare("SELECT id FROM users WHERE role='doctor' AND deleted=0")
  .all()
  .forEach((x) => ensureDoctor(x.id, false)); // bù hồ sơ cho tài khoản cũ
const DOCQ =
  "SELECT d.*, u.username FROM doctors d JOIN users u ON u.id=d.user_id";
const ownDoctor = (u) =>
  db.prepare("SELECT * FROM doctors WHERE user_id=?").get(u.id);
const tx = (fn) => {
  db.exec("BEGIN");
  try {
    const r = fn();
    db.exec("COMMIT");
    return r;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
};

const routes = {
  "POST /api/auth/register": async (q, r, u, b) => {
    const name = String(b.fullname || "").trim(),
      phone = normPhone(b.phone),
      email = String(b.email || "")
        .trim()
        .toLowerCase(),
      dob = String(b.dob || ""),
      pw = String(b.password || "");
    if (!name) throw fail(400, "Vui lòng nhập họ và tên");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
      dob > new Date().toISOString().slice(0, 10) ||
      dob < "1900-01-01"
    )
      throw fail(400, "Ngày sinh không hợp lệ");
    if (!/^0\d{9}$/.test(phone))
      throw fail(400, "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0");
    if (!EMAIL.test(email)) throw fail(400, "Email không hợp lệ");
    if (pw.length < 8) throw fail(400, "Mật khẩu tối thiểu 8 ký tự");
    if (
      db
        .prepare("SELECT 1 FROM users WHERE username=? OR phone=?")
        .get(phone, phone)
    )
      throw fail(409, "Số điện thoại đã được đăng ký");
    if (db.prepare("SELECT 1 FROM users WHERE lower(email)=?").get(email))
      throw fail(409, "Email đã được đăng ký");
    const n = db
      .prepare(
        "INSERT INTO users(username,fullname,email,phone,dob,pw) VALUES(?,?,?,?,?,?)",
      )
      .run(phone, name, email, phone, dob, hash(pw));
    const uid = Number(n.lastInsertRowid),
      code = makeCode(uid);
    db.prepare("UPDATE users SET patient_code=?,username=? WHERE id=?").run(
      code,
      code,
      uid,
    );
    return [
      200,
      { user: pub(db.prepare("SELECT * FROM users WHERE id=?").get(uid)) },
      cookie(r, sign({ id: uid }), 604800),
    ];
  },
  "POST /api/auth/login": async (q, r, u, b) => {
    const raw = String(b.identifier || "")
        .trim()
        .toLowerCase(),
      id = /^[\d\s.+\-]+$/.test(raw) ? normPhone(raw) : raw,
      k = q.socket.remoteAddress + id,
      a = attempts.get(k) || { n: 0, t: 0 };
    if (a.n >= 5 && Date.now() - a.t < 9e5)
      throw fail(429, "Thử sai quá nhiều lần, vui lòng đợi 15 phút");
    const x = db
      .prepare(
        "SELECT * FROM users WHERE (lower(username)=? OR lower(email)=? OR phone=?) AND active=1",
      )
      .get(id, id, id);
    if (!x || !verify(String(b.password || ""), x.pw)) {
      attempts.set(k, { n: a.n + 1, t: Date.now() });
      throw fail(401, "Sai tài khoản hoặc mật khẩu");
    }
    attempts.delete(k);
    return [200, { user: pub(x) }, cookie(r, sign(x), 604800)];
  },
  "POST /api/auth/logout": async (q, r) => [
    200,
    { ok: true },
    cookie(r, "", 0),
  ],
  "GET /api/me": async (q, r, u) => [200, { user: pub(need(u)) }],
  "PUT /api/me": async (q, r, u, b) => {
    need(u);
    const f = (k) => (b[k] === "" ? null : (b[k] ?? null));
    if (b.phone) {
      b.phone = normPhone(b.phone);
      if (!/^0\d{9}$/.test(b.phone))
        throw fail(400, "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0");
      if (
        db
          .prepare("SELECT 1 FROM users WHERE phone=? AND id!=?")
          .get(b.phone, u.id)
      )
        throw fail(409, "Số điện thoại đã được đăng ký");
    }
    if (b.email) {
      b.email = String(b.email).trim().toLowerCase();
      if (!EMAIL.test(b.email)) throw fail(400, "Email không hợp lệ");
      if (
        db
          .prepare("SELECT 1 FROM users WHERE lower(email)=? AND id!=?")
          .get(b.email, u.id)
      )
        throw fail(409, "Email đã được đăng ký");
    }
    db.prepare(
      "UPDATE users SET fullname=COALESCE(?,fullname),email=COALESCE(?,email),phone=COALESCE(?,phone),dob=COALESCE(?,dob),emergency_name=COALESCE(?,emergency_name),emergency_relation=COALESCE(?,emergency_relation),emergency_phone=COALESCE(?,emergency_phone),username=COALESCE(?,username) WHERE id=?",
    ).run(
      f("fullname"),
      f("email"),
      f("phone"),
      f("dob"),
      f("emergencyName"),
      f("emergencyRelation"),
      f("emergencyPhone"),
      null,
      u.id,
    );
    return [
      200,
      { user: pub(db.prepare("SELECT * FROM users WHERE id=?").get(u.id)) },
    ];
  },
  "POST /api/me/password": async (q, r, u, b) => {
    need(u);
    if (!verify(String(b.oldPassword || ""), u.pw))
      throw fail(400, "Mật khẩu cũ không đúng");
    if (String(b.newPassword || "").length < 8)
      throw fail(400, "Mật khẩu mới tối thiểu 8 ký tự");
    db.prepare("UPDATE users SET pw=? WHERE id=?").run(
      hash(b.newPassword),
      u.id,
    );
    return [200, { ok: true }];
  },
  "GET /api/schedule": async (q, r, u) => {
    need(u);
    const out = {};
    for (const s of db
      .prepare(
        "SELECT s.dow,s.slots,d.id,d.name,d.specialty,d.rating,d.reviews FROM schedules s JOIN doctors d ON d.id=s.doctor_id WHERE d.active=1",
      )
      .all())
      (out[s.dow] ||= []).push({
        id: s.id,
        name: s.name,
        specialty: s.specialty,
        rating: s.rating,
        reviews: s.reviews,
        slots: JSON.parse(s.slots),
      });
    return [200, out];
  },
  "GET /api/booked": async (q, r, u, b, url) => {
    need(u);
    return [
      200,
      db
        .prepare(
          "SELECT time FROM appointments WHERE doctor_id=? AND date=? AND status!='cancelled'",
        )
        .all(url.searchParams.get("doctorId"), url.searchParams.get("date"))
        .map((x) => x.time),
    ];
  },
  "POST /api/appointments": async (q, r, u, b) => {
    need(u, "patient");
    const d = db.prepare("SELECT * FROM doctors WHERE id=?").get(b.doctorId);
    if (!d || !d.active)
      throw fail(400, "Bác sĩ không tồn tại hoặc tạm ngưng khám");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || !/^\d{2}:\d{2}$/.test(b.time))
      throw fail(400, "Ngày/giờ không hợp lệ");
    const dow = new Date(b.date + "T00:00:00").getDay(),
      sc = db
        .prepare("SELECT slots FROM schedules WHERE doctor_id=? AND dow=?")
        .get(d.id, dow);
    if (!sc || !JSON.parse(sc.slots).includes(b.time))
      throw fail(400, "Bác sĩ không có lịch vào khung giờ này");
    if (new Date(`${b.date}T${b.time}:00`) < new Date())
      throw fail(400, "Không thể đặt lịch trong quá khứ");
    if (
      db
        .prepare(
          "SELECT 1 FROM appointments WHERE doctor_id=? AND date=? AND time=? AND status!='cancelled'",
        )
        .get(d.id, b.date, b.time)
    )
      throw fail(409, "Khung giờ này vừa có người đặt, vui lòng chọn giờ khác");
    if (
      db
        .prepare(
          "SELECT 1 FROM appointments WHERE patient_id=? AND date=? AND time=? AND status!='cancelled'",
        )
        .get(u.id, b.date, b.time)
    )
      throw fail(409, "Bạn đã có lịch khám khác vào khung giờ này");
    const id = "appt_" + crypto.randomUUID().slice(0, 8);
    const ins = db
      .prepare(
        "INSERT INTO appointments(id,patient_id,doctor_id,specialty,specialty_icon,condition,date,time) VALUES(?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        u.id,
        d.id,
        b.specialty || d.specialty,
        b.specialtyIcon || "category",
        String(b.condition || "").slice(0, 1000),
        b.date,
        b.time,
      );
    db.prepare("UPDATE appointments SET code=? WHERE id=?").run(
      "LH" + String(ins.lastInsertRowid).padStart(6, "0"),
      id,
    );
    return [201, apptOut(db.prepare(APPT + " WHERE a.id=?").get(id))];
  },
  "GET /api/appointments": async (q, r, u, b, url) => {
    need(u);
    const cond = [],
      p = [];
    if (u.role === "patient") {
      cond.push("a.patient_id=?");
      p.push(u.id);
    } else if (u.role === "doctor") {
      cond.push("d.user_id=?");
      p.push(u.id);
    }
    const k = (url.searchParams.get("q") || "").trim().toLowerCase();
    if (k) {
      cond.push("(lower(a.code) LIKE ? OR lower(a.id) LIKE ?)");
      p.push(`%${k}%`, `%${k}%`);
    }
    const rows = db
      .prepare(
        APPT +
          (cond.length ? " WHERE " + cond.join(" AND ") : "") +
          " ORDER BY a.date DESC,a.time DESC",
      )
      .all(...p)
      .map(apptOut);
    return [
      200,
      u.role === "admin"
        ? rows.map((x) => ({ ...x, condition: undefined }))
        : rows,
    ];
  },
  "PATCH /api/appointments/:id/cancel": async (q, r, u, b, url, id) => {
    need(u);
    const a = db.prepare(APPT + " WHERE a.id=?").get(id);
    if (!a) throw fail(404, "Không tìm thấy lịch hẹn");
    if (u.role === "patient" && a.patient_id !== u.id)
      throw fail(403, "Không đủ quyền truy cập");
    if (
      u.role === "doctor" &&
      db.prepare("SELECT user_id FROM doctors WHERE id=?").get(a.doctor_id)
        .user_id !== u.id
    )
      throw fail(403, "Không đủ quyền truy cập");
    if (a.status !== "upcoming")
      throw fail(400, "Chỉ hủy được lịch đang chờ khám");
    const reason = String(b.reason || "")
      .trim()
      .slice(0, 300);
    if (u.role === "patient" && new Date(`${a.date}T${a.time}:00`) < new Date())
      throw fail(400, "Không thể hủy lịch đã qua giờ khám");
    if (u.role !== "patient" && reason.length < 3)
      throw fail(400, "Vui lòng nhập lý do hủy lịch");
    db.prepare(
      "UPDATE appointments SET status='cancelled',cancel_reason=?,cancelled_by=? WHERE id=?",
    ).run(reason || null, u.role, id);
    return [200, { ok: true }];
  },
  "POST /api/prescriptions": async (q, r, u, b) => {
    need(u, "doctor");
    const a = db.prepare(APPT + " WHERE a.id=?").get(b.appointmentId);
    if (!a) throw fail(404, "Không tìm thấy lịch hẹn");
    if (
      u.role === "doctor" &&
      db.prepare("SELECT user_id FROM doctors WHERE id=?").get(a.doctor_id)
        .user_id !== u.id
    )
      throw fail(403, "Không đủ quyền truy cập");
    const n = db
      .prepare(
        "INSERT INTO prescriptions(appointment_id,patient_id,doctor_id,diagnosis,items) VALUES(?,?,?,?,?)",
      )
      .run(
        a.id,
        a.patient_id,
        a.doctor_id,
        b.diagnosis || "",
        JSON.stringify(b.items || []),
      );
    return [201, { id: Number(n.lastInsertRowid) }];
  },
  "GET /api/prescriptions": async (q, r, u) => {
    need(u, "patient", "doctor");
    const w =
      u.role === "patient"
        ? "WHERE p.patient_id=" + u.id
        : u.role === "doctor"
          ? `WHERE p.doctor_id IN (SELECT id FROM doctors WHERE user_id=${u.id})`
          : "";
    return [
      200,
      db
        .prepare(
          `SELECT p.*,d.name doctor_name FROM prescriptions p JOIN doctors d ON d.id=p.doctor_id ${w} ORDER BY p.id DESC`,
        )
        .all()
        .map((x) => ({ ...x, items: JSON.parse(x.items) })),
    ];
  },
  "GET /api/admin/stats": async (q, r, u) => {
    need(u, "admin");
    const c = (x) => db.prepare(x).get().n;
    return [
      200,
      {
        patients: c(
          "SELECT COUNT(*) n FROM users WHERE role='patient' AND deleted=0",
        ),
        doctors: c(
          "SELECT COUNT(*) n FROM doctors d JOIN users u ON u.id=d.user_id WHERE u.deleted=0",
        ),
        upcoming: c(
          "SELECT COUNT(*) n FROM appointments WHERE status='upcoming'",
        ),
        cancelled: c(
          "SELECT COUNT(*) n FROM appointments WHERE status='cancelled'",
        ),
      },
    ];
  },
  "GET /api/admin/users": async (q, r, u, b, url) => {
    need(u, "admin");
    const k = (url.searchParams.get("q") || "").trim().toLowerCase(),
      p = [];
    let w = "WHERE u.deleted=0";
    if (k) {
      const l = `%${k}%`;
      w +=
        " AND (lower(u.patient_code) LIKE ? OR lower(u.fullname) LIKE ? OR lower(u.username) LIKE ? OR lower(COALESCE(u.email,'')) LIKE ? OR COALESCE(u.phone,'') LIKE ? OR CAST(u.id AS TEXT)=?)";
      p.push(l, l, l, l, l, k);
    }
    return [
      200,
      db
        .prepare(
          `SELECT u.*, (SELECT COUNT(*) FROM appointments WHERE patient_id=u.id) AS appt_count FROM users u ${w} ORDER BY u.id`,
        )
        .all(...p)
        .map((x) => ({
          ...pub(x),
          active: !!x.active,
          createdAt: x.created_at,
          apptCount: x.appt_count,
        })),
    ];
  },
  "DELETE /api/admin/users/:id": async (q, r, u, b, url, id) => {
    need(u, "admin");
    if (+id === u.id) throw fail(400, "Không thể tự xóa tài khoản của mình");
    const t = db
      .prepare("SELECT * FROM users WHERE id=? AND deleted=0")
      .get(id);
    if (!t) throw fail(404, "Không tìm thấy người dùng");
    const doc = db.prepare("SELECT id FROM doctors WHERE user_id=?").get(id),
      dId = doc ? doc.id : "";
    const used =
      db
        .prepare(
          "SELECT COUNT(*) n FROM appointments WHERE patient_id=? OR doctor_id=?",
        )
        .get(id, dId).n +
      db
        .prepare(
          "SELECT COUNT(*) n FROM prescriptions WHERE patient_id=? OR doctor_id=?",
        )
        .get(id, dId).n;
    tx(() => {
      db.prepare(
        "UPDATE appointments SET status='cancelled',cancel_reason='Tài khoản đã bị xóa',cancelled_by='admin' WHERE status='upcoming' AND (patient_id=? OR doctor_id=?)",
      ).run(id, dId);
      if (!used) {
        if (doc) {
          db.prepare("DELETE FROM schedules WHERE doctor_id=?").run(doc.id);
          db.prepare("DELETE FROM doctors WHERE id=?").run(doc.id);
        }
        db.prepare("DELETE FROM users WHERE id=?").run(id);
      } else {
        if (doc)
          db.prepare("UPDATE doctors SET active=0 WHERE id=?").run(doc.id); // giữ lại lịch sử khám phục vụ hóa đơn, giải phóng SĐT/email
        db.prepare(
          "UPDATE users SET deleted=1,active=0,username='deleted_'||id,email=NULL,phone=NULL,pw='!' WHERE id=?",
        ).run(id);
      }
    });
    return [200, { ok: true, mode: used ? "soft" : "hard" }];
  },
  "PATCH /api/admin/users/:id": async (q, r, u, b, url, id) => {
    need(u, "admin");
    if (+id === u.id)
      throw fail(400, "Không thể tự thay đổi tài khoản của mình");
    if (b.role && !["patient", "doctor", "admin"].includes(b.role))
      throw fail(400, "Vai trò không hợp lệ");
    const target = db.prepare("SELECT * FROM users WHERE id=?").get(id);
    if (!target) throw fail(404, "Không tìm thấy người dùng");
    tx(() => {
      db.prepare(
        "UPDATE users SET role=COALESCE(?,role),active=COALESCE(?,active) WHERE id=?",
      ).run(b.role ?? null, b.active === undefined ? null : +!!b.active, id);
      const now = db
        .prepare("SELECT role,active FROM users WHERE id=?")
        .get(id);
      if (now.role === "doctor") {
        ensureDoctor(+id, b.role === "doctor" && target.role !== "doctor");
        if (b.active !== undefined)
          db.prepare("UPDATE doctors SET active=? WHERE user_id=?").run(
            now.active,
            id,
          );
      } else db.prepare("UPDATE doctors SET active=0 WHERE user_id=?").run(id);
    });
    return [200, { ok: true }];
  },
  "PATCH /api/appointments/:id/complete": async (q, r, u, b, url, id) => {
    need(u, "doctor");
    const a = db.prepare(APPT + " WHERE a.id=?").get(id);
    if (!a) throw fail(404, "Không tìm thấy lịch hẹn");
    if (u.role === "doctor" && a.doctor_id !== ownDoctor(u)?.id)
      throw fail(403, "Không đủ quyền truy cập");
    if (a.status !== "upcoming")
      throw fail(400, "Chỉ đánh dấu hoàn thành được lịch đang chờ khám");
    db.prepare("UPDATE appointments SET status='past' WHERE id=?").run(id);
    return [200, { ok: true }];
  },
  "GET /api/doctor/me": async (q, r, u) => {
    need(u, "doctor");
    const d = ownDoctor(u);
    if (!d) throw fail(404, "Chưa có hồ sơ bác sĩ");
    return [200, docOut({ ...d, username: u.username })];
  },
  "PUT /api/doctor/schedule": async (q, r, u, b) => {
    need(u, "doctor");
    const d = ownDoctor(u);
    if (!d) throw fail(404, "Chưa có hồ sơ bác sĩ");
    tx(() => setSchedule(d.id, b.schedule));
    return [200, { ok: true }];
  },
  "GET /api/admin/doctors": async (q, r, u) => {
    need(u, "admin");
    return [
      200,
      db
        .prepare(DOCQ + " WHERE u.deleted=0 ORDER BY d.id")
        .all()
        .map(docOut),
    ];
  },
  "POST /api/admin/doctors": async (q, r, u, b) => {
    need(u, "admin");
    const name = String(b.name || "").trim(),
      specialty = String(b.specialty || "").trim(),
      un = String(b.username || "")
        .trim()
        .toLowerCase();
    if (!name || !specialty || !un)
      throw fail(400, "Vui lòng nhập họ tên, chuyên khoa và tên đăng nhập");
    if (String(b.password || "").length < 8)
      throw fail(400, "Mật khẩu tối thiểu 8 ký tự");
    if (db.prepare("SELECT 1 FROM users WHERE username=?").get(un))
      throw fail(409, "Tên đăng nhập đã tồn tại");
    const id = tx(() => {
      const uid = Number(
        db
          .prepare(
            "INSERT INTO users(username,fullname,role,pw) VALUES(?,?,'doctor',?)",
          )
          .run(un, name, hash(b.password)).lastInsertRowid,
      );
      db.prepare("UPDATE users SET patient_code=? WHERE id=?").run(
        makeCode(uid, "doctor"),
        uid,
      );
      const nid =
        "d" +
        ((db
          .prepare("SELECT MAX(CAST(SUBSTR(id,2) AS INTEGER)) m FROM doctors")
          .get().m || 0) +
          1);
      db.prepare(
        "INSERT INTO doctors(id,user_id,name,specialty) VALUES(?,?,?,?)",
      ).run(nid, uid, name, specialty);
      setSchedule(nid, b.schedule);
      return nid;
    });
    return [201, docOut(db.prepare(DOCQ + " WHERE d.id=?").get(id))];
  },
  "PUT /api/admin/doctors/:id": async (q, r, u, b, url, id) => {
    need(u, "admin");
    const d = db.prepare("SELECT * FROM doctors WHERE id=?").get(id);
    if (!d) throw fail(404, "Không tìm thấy bác sĩ");
    const name = b.name === undefined ? d.name : String(b.name).trim(),
      sp = b.specialty === undefined ? d.specialty : String(b.specialty).trim();
    if (!name || !sp)
      throw fail(400, "Họ tên và chuyên khoa không được để trống");
    tx(() => {
      db.prepare("UPDATE doctors SET name=?,specialty=? WHERE id=?").run(
        name,
        sp,
        id,
      );
      db.prepare("UPDATE users SET fullname=? WHERE id=?").run(name, d.user_id);
      if (b.active !== undefined) {
        db.prepare("UPDATE doctors SET active=? WHERE id=?").run(
          +!!b.active,
          id,
        );
        db.prepare("UPDATE users SET active=? WHERE id=?").run(
          +!!b.active,
          d.user_id,
        );
      }
      if (b.schedule !== undefined) setSchedule(id, b.schedule);
    });
    return [200, docOut(db.prepare(DOCQ + " WHERE d.id=?").get(id))];
  },
};
const match = (m, p) => {
  for (const k in routes) {
    const [km, kp] = k.split(" ");
    if (km !== m) continue;
    const a = kp.split("/"),
      b = p.split("/");
    if (a.length !== b.length) continue;
    const ids = [];
    if (a.every((s, i) => (s[0] === ":" ? (ids.push(b[i]), true) : s === b[i])))
      return [routes[k], ids];
  }
  return null;
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      if (url.pathname.startsWith("/api/")) {
        const m = match(req.method, url.pathname);
        if (!m) throw fail(404, "API không tồn tại");
        const [code, data, h] = await m[0](
          req,
          res,
          getUser(req),
          req.method === "GET" ? {} : await body(req),
          url,
          ...m[1],
        );
        return send(res, code, data, h);
      }
      let f = path.normalize(
        path.join(PUB, url.pathname === "/" ? "homepage.html" : url.pathname),
      );
      if (
        !f.startsWith(PUB) ||
        !fs.existsSync(f) ||
        fs.statSync(f).isDirectory()
      ) {
        res.writeHead(404);
        return res.end("Not found");
      }
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(f)] || "application/octet-stream",
      });
      fs.createReadStream(f).pipe(res);
    } catch (e) {
      const known = Number.isInteger(e.code);
      send(res, known ? e.code : 500, {
        error: known ? e.message : "Lỗi máy chủ",
      });
      if (!known) console.error(e);
    }
  })
  .listen(PORT, () =>
    console.log(`ROOM of HEALTH chạy tại http://localhost:${PORT}`),
  );
