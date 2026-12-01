
PRAGMA foreign_keys = ON;

-- 1) users: mọi tài khoản (bệnh nhân, bác sĩ, quản trị viên)
CREATE TABLE IF NOT EXISTS users (
  id                 INTEGER PRIMARY KEY,
  username           TEXT UNIQUE NOT NULL,           -- tên đăng nhập (bệnh nhân: trùng mã ID)
  email              TEXT,
  phone              TEXT,
  fullname           TEXT,
  dob                TEXT,                           -- ngày sinh, dạng YYYY-MM-DD
  emergency_name     TEXT,                           -- liên hệ khẩn cấp
  emergency_relation TEXT,
  emergency_phone    TEXT,
  pw                 TEXT NOT NULL,                  -- mật khẩu đã băm (scrypt), KHÔNG lưu mật khẩu thật
  role               TEXT NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','doctor','admin')),
  active             INTEGER DEFAULT 1,              -- 1: hoạt động, 0: bị khóa
  created_at         TEXT DEFAULT CURRENT_TIMESTAMP,
  patient_code       TEXT,                           -- mã ID tài khoản: BN000002, BS000003, QT000001
  deleted            INTEGER DEFAULT 0               -- 1: đã xóa mềm (giữ lịch sử khám)
);

-- 2) doctors: hồ sơ bác sĩ (gắn với 1 tài khoản có role = doctor)
CREATE TABLE IF NOT EXISTS doctors (
  id        TEXT PRIMARY KEY,                        -- d1, d2, ...
  user_id   INTEGER REFERENCES users(id),
  name      TEXT,
  specialty TEXT,                                    -- chuyên khoa
  rating    REAL    DEFAULT 5,
  reviews   INTEGER DEFAULT 0,
  active    INTEGER DEFAULT 1                        -- 0: tạm ngưng nhận khám
);

-- 3) schedules: lịch làm việc của bác sĩ theo thứ trong tuần
CREATE TABLE IF NOT EXISTS schedules (
  doctor_id TEXT REFERENCES doctors(id),
  dow       INTEGER,                                 -- 0 = Chủ nhật, 1 = Thứ hai, ... 6 = Thứ bảy
  slots     TEXT,                                    -- danh sách giờ khám dạng JSON, vd ["08:00","09:30"]
  PRIMARY KEY (doctor_id, dow)
);

-- 4) appointments: lịch hẹn khám (mã LHxxxxxx dùng cho hóa đơn)
CREATE TABLE IF NOT EXISTS appointments (
  id             TEXT PRIMARY KEY,
  patient_id     INTEGER REFERENCES users(id),
  doctor_id      TEXT    REFERENCES doctors(id),
  specialty      TEXT,
  specialty_icon TEXT,
  condition      TEXT,                               -- tình trạng/triệu chứng bệnh nhân mô tả
  date           TEXT,                               -- YYYY-MM-DD
  time           TEXT,                               -- HH:MM
  status         TEXT DEFAULT 'upcoming' CHECK (status IN ('upcoming','past','cancelled')),
  fee            TEXT DEFAULT '300.000đ',
  location       TEXT DEFAULT 'Cơ sở 1 – Quận 1',
  created_at     TEXT DEFAULT CURRENT_TIMESTAMP,
  code           TEXT,                               -- mã buổi khám: LH000001
  cancel_reason  TEXT,
  cancelled_by   TEXT                                -- patient | doctor | admin
);

-- 5) prescriptions: đơn thuốc do bác sĩ kê sau buổi khám
CREATE TABLE IF NOT EXISTS prescriptions (
  id             INTEGER PRIMARY KEY,
  appointment_id TEXT REFERENCES appointments(id),
  patient_id     INTEGER,
  doctor_id      TEXT,
  diagnosis      TEXT,
  items          TEXT,                               -- danh sách thuốc dạng JSON
  created_at     TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_patient_code ON users(patient_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_appt_code    ON appointments(code);
