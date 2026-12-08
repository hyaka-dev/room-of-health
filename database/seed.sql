-- Dữ liệu mẫu (seed) – mật khẩu đã băm scrypt; mật khẩu demo xem README
-- Chạy sau schema.sql (xem database/init-db.js)

-- users: 1 quản trị, 1 bệnh nhân, 5 bác sĩ
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(1,'admin','Quản trị viên','admin','fd1111bc12f910c3ef90c817f1687b2f:10f001f86b411b9d80e6dd321d62c1965f50b6eaf27cc50372b222e31ce770a76582c27ce6cc556bcb4c05dd7969de13b7257850ec713ddc7061172b662159aa','admin@roh.vn','QT000001');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(2,'benhnhan','Nguyễn Văn A','patient','db6d2f240704e5517e1818403b905976:09d8695280679ffe7201a3d08b37950cdabb4b7219e5afe284c6e0de5fd4ef844fa53bb1bf1777fa997af18403d2f8dbd8a0f69acaff0ae98a52500b6bbd5ba6','a@gmail.com','BN000002');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(3,'bs_d1','BS. Nguyễn Minh Anh','doctor','6d10c76986c4f4f52f04ce2ba51b5c9b:c04173bb5b2611bc641fcdd4548246635d8e57ff90d2b55eb511b0ab4319dc0d5406a047bdfb709535c347501e41eab4607d70d11e188d60049621330705f87b','d1@roh.vn','BS000003');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(4,'bs_d2','ThS.BS. Trần Hoàng Nam','doctor','897cb05db48ae9fae3eb48f5221c98b4:ac3c1771c4646ae4be31a215b990d33e12dc36f64c35d879cda368654e25e839873c8da27bbf6a44add43b5d13f7084b7f64aeec9794e541238251ba5cc113d8','d2@roh.vn','BS000004');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(5,'bs_d3','BS. Lê Thị Hương','doctor','9c7e18e65f4e725ae1f8d828a1aa084a:cab503b52c997d33a128569e87d3fbe269d0bab794bf4683ba9a1fda37cb14b0023800927b9fcff74db601620f443c8eef55624f0e7f5d2b30b60c3a092d3633','d3@roh.vn','BS000005');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(6,'bs_d4','ThS.BS. Phạm Hùng','doctor','5f02587d0ac46996251771919eafb571:7e9a8e8429c699f4d145ee4b7a9aefc0f16e81b5b3a4e7feac79502c9f06d0bd3cfa56e599434f0a4ba30dd9f6bf562c8c39944a104275d748945a418e59fbee','d4@roh.vn','BS000006');
INSERT INTO users(id,username,fullname,role,pw,email,patient_code) VALUES(7,'bs_d5','BS. Võ Thanh Tâm','doctor','50456acd13f66d968e68c2bae72b41fc:8678265cbc5e40c4e5995ac92455e3e015407767ac2c0e840bd41a2c8b2b751e32acfcb68887251a8c561be06b7e21daa58d6ce230c936a05e20fdae59c67ddb','d5@roh.vn','BS000007');

-- doctors: hồ sơ bác sĩ (user_id 3..7)
INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES('d1',3,'BS. Nguyễn Minh Anh','Tim mạch',4.9,120);
INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES('d2',4,'ThS.BS. Trần Hoàng Nam','Nội tổng quát',4.7,85);
INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES('d3',5,'BS. Lê Thị Hương','Da liễu',4.8,97);
INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES('d4',6,'ThS.BS. Phạm Hùng','Nhi khoa',4.9,140);
INSERT INTO doctors(id,user_id,name,specialty,rating,reviews) VALUES('d5',7,'BS. Võ Thanh Tâm','Tai Mũi Họng',4.6,63);

-- schedules: lịch làm việc theo thứ (0 = Chủ nhật ... 6 = Thứ bảy)
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d1',1,'["08:00","09:00","10:00","14:00","15:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d1',3,'["08:00","09:30","11:00","14:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d1',6,'["08:00","09:00","10:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d2',1,'["08:30","10:30","13:30","16:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d2',4,'["08:00","10:00","13:00","15:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d3',2,'["09:00","10:00","11:00","14:30","15:30"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d3',5,'["08:00","09:00","10:30","13:30"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d4',3,'["08:30","09:30","13:00","14:30","16:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d4',5,'["08:30","11:00","14:00","16:00"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d5',4,'["09:00","10:30","14:00","15:30"]');
INSERT INTO schedules(doctor_id,dow,slots) VALUES('d5',6,'["08:30","10:00"]');