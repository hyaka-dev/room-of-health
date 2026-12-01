// Tạo database từ schema.sql + seed.sql
// Cách dùng (chạy ở thư mục gốc dự án):  node --no-warnings database/init-db.js [--reset]
const fs = require('node:fs'), path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const dir = path.join(__dirname, '..', 'backend', 'data'), file = path.join(dir, 'roh.db');
if (fs.existsSync(file) && !process.argv.includes('--reset')) {
  console.log('Đã có database: ' + file + '\nThêm --reset để xóa và tạo lại (SẼ MẤT DỮ LIỆU HIỆN CÓ, hãy tắt server trước).');
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });
if (fs.existsSync(file)) fs.unlinkSync(file);
const db = new DatabaseSync(file);
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
db.exec(fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8'));
for (const t of ['users', 'doctors', 'schedules', 'appointments', 'prescriptions'])
  console.log(t.padEnd(14), String(db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n).padStart(3), 'dòng');
console.log('Đã tạo database: ' + file);
