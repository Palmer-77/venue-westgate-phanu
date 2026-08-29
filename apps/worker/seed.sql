-- Demo seed. Password for admin: admin1234
-- Hash: pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$K_pXx-2bppVSdrvFjtc3UGc6WvLnq_s9vQRRG3DRfa0

DELETE FROM bookings;
DELETE FROM facility_blocks;
DELETE FROM facility_schedule_rules;
DELETE FROM repair_tickets;
DELETE FROM finance_import_logs;
DELETE FROM finance_snapshots;
DELETE FROM announcements;
DELETE FROM payment_slips;
DELETE FROM payment_periods;
DELETE FROM payment_info;
DELETE FROM contacts;
DELETE FROM repair_categories;
DELETE FROM facilities;
DELETE FROM users;

INSERT INTO users (id, name, username, password_hash, role, active, created_at, updated_at) VALUES
('usr_admin', 'Super Admin', 'admin', 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$K_pXx-2bppVSdrvFjtc3UGc6WvLnq_s9vQRRG3DRfa0', 'super_admin', 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('usr_finance', 'ฝ่ายการเงิน', 'finance', 'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$K_pXx-2bppVSdrvFjtc3UGc6WvLnq_s9vQRRG3DRfa0', 'finance_officer', 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO repair_categories (id, name, active, sort_order, created_at, updated_at) VALUES
('rc_elec', 'ไฟฟ้า/แสงสว่าง', 1, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rc_water', 'ประปา/ท่อน้ำ', 1, 2, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rc_road', 'ถนน/ทางเดิน', 1, 3, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rc_other', 'อื่นๆ', 1, 4, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO facilities (id, name, description, active, sort_order, capacity, created_at, updated_at) VALUES
('fac_club', 'สโมสร', 'ห้องประชุม/จัดกิจกรรม', 1, 1, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('fac_field', 'สนาม', 'สนามกีฬา/ออกกำลังกาย', 1, 2, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

-- Default schedule: every day, morning / afternoon / evening
INSERT INTO facility_schedule_rules (id, facility_id, day_of_week, start_time, end_time, label, created_at, updated_at) VALUES
('rule_club_0_m', 'fac_club', 0, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_0_a', 'fac_club', 0, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_0_e', 'fac_club', 0, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_1_m', 'fac_club', 1, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_1_a', 'fac_club', 1, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_1_e', 'fac_club', 1, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_2_m', 'fac_club', 2, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_2_a', 'fac_club', 2, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_2_e', 'fac_club', 2, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_3_m', 'fac_club', 3, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_3_a', 'fac_club', 3, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_3_e', 'fac_club', 3, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_4_m', 'fac_club', 4, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_4_a', 'fac_club', 4, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_4_e', 'fac_club', 4, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_5_m', 'fac_club', 5, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_5_a', 'fac_club', 5, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_5_e', 'fac_club', 5, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_6_m', 'fac_club', 6, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_6_a', 'fac_club', 6, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_club_6_e', 'fac_club', 6, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_0_m', 'fac_field', 0, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_0_a', 'fac_field', 0, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_0_e', 'fac_field', 0, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_1_m', 'fac_field', 1, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_1_a', 'fac_field', 1, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_1_e', 'fac_field', 1, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_2_m', 'fac_field', 2, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_2_a', 'fac_field', 2, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_2_e', 'fac_field', 2, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_3_m', 'fac_field', 3, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_3_a', 'fac_field', 3, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_3_e', 'fac_field', 3, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_4_m', 'fac_field', 4, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_4_a', 'fac_field', 4, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_4_e', 'fac_field', 4, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_5_m', 'fac_field', 5, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_5_a', 'fac_field', 5, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_5_e', 'fac_field', 5, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_6_m', 'fac_field', 6, '09:00', '12:00', 'เช้า', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_6_a', 'fac_field', 6, '13:00', '17:00', 'บ่าย', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('rule_field_6_e', 'fac_field', 6, '17:00', '21:00', 'เย็น', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO payment_info (id, bank_name, account_name, account_number, instructions, sort_order, active, created_at, updated_at) VALUES
('pay_main', 'ธนาคารกรุงไทย', 'นิติบุคคลหมู่บ้าน Venue Westgate', '000-0-00000-0', 'กรุณาแนบสลิปในแอปหลังโอน', 1, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO payment_periods (id, label, amount, upload_start, upload_end, instructions, active, created_at, updated_at) VALUES
('pperiod_aug69', 'ค่าส่วนกลาง ส.ค. 2569', 3500, '2026-08-01', '2026-08-31', 'โอนตามยอดด้านล่าง แล้วอัปโหลดสลิปภายในช่วงเวลา', 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO contacts (id, name, role_label, phone, line_url, sort_order, active, created_at, updated_at) VALUES
('ct_juristic', 'สำนักงานนิติ', 'นิติบุคคล', '02-000-0000', NULL, 1, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z'),
('ct_committee', 'คณะกรรมการ', 'ประธานกรรมการ', '08x-xxx-xxxx', NULL, 2, 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');

INSERT INTO announcements (id, title, body, pinned, published_at, created_at, updated_at) VALUES
('ann_welcome', 'ยินดีต้อนรับสู่ Venue Westgate', 'ระบบแจ้งข่าวสารและบริการลูกบ้านผ่าน LINE — อัปเดตงบการเงินและประกาศได้ที่นี่', 1, '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z', '2026-08-29T08:00:00.000Z');
