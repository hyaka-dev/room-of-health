# ROOM of HEALTH – Hệ thống quản lý phòng khám

Nhóm: Phạm Đình Khang
Nguyễn Lê Huy Vũ
Hy A Nik Ka
Nguyễn Nhật Vũ
Hoàng · Đề tài: Quản lý phòng khám

## Công nghệ

- Frontend: HTML, CSS, JavaScript, Tailwind CSS
- Backend: Node.js (không dùng thư viện ngoài)
- Database: SQLite (module có sẵn của Node.js)

## Cách chạy

Yêu cầu Node.js từ 22.13 trở lên (kiểm tra bằng `node -v`).

1. Mở terminal, vào thư mục backend: `cd backend`
2. Chạy: `npm start`
3. Mở trình duyệt: http://localhost:3000
   Không cần `npm install`. Database tự tạo ở lần chạy đầu tiên.

## Tài khoản demo

| Vai trò   | Tài khoản     | Mật khẩu    |
| --------- | ------------- | ----------- |
| Quản trị  | admin         | Admin@123   |
| Bác sĩ    | bs_d1 … bs_d5 | Doctor@123  |
| Bệnh nhân | benhnhan      | Patient@123 |

Đây là tài khoản dùng để trình diễn, cần đổi khi triển khai thật.

## Cấu trúc thư mục

- backend/: server.js (API, đăng nhập, phân quyền, cơ sở dữ liệu)
- frontend/: các trang HTML và thư mục js/
- database/: file SQL tạo bảng
- docs/: tài liệu thiết kế và kiểm thử
