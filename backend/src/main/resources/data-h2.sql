-- H2 种子数据脚本（按外键依赖顺序插入）

-- 1. 租户数据
INSERT INTO tenant (code, name, contact) VALUES ('SZ000001','娱乐集团','owner@example.com');

-- 2. 角色数据（依赖 tenant）
INSERT INTO role (tenant_code, name, description) VALUES
  ('SZ000001','TENANT_ADMIN','租户管理员'),
  ('SZ000001','STORE_MANAGER','店铺店长'),
  ('SZ000001','CUSTOMER','客户');

-- 3. 店铺数据（依赖 tenant）
INSERT INTO store (tenant_code, name, address, phone, open_time, close_time, status, description, album_dir) VALUES 
('SZ000001', '电竞时代旗舰店', '北京市朝阳区三里屯太古里', '010-12345678', '10:00:00', '23:00:00', 0, '专业电竞设备，舒适游戏环境。', '/albums/store1'),
('SZ000001', '游戏世界体验店', '北京市海淀区中关村', '010-87654321', '09:00:00', '23:00:00', 0, '多样化游戏选择，优质服务。', '/albums/store2');

-- 4. 房间数据（依赖 tenant, store）
INSERT INTO room (tenant_code, store_id, name, game_type, capacity, hourly_price, status, available_start, available_end, description, equipment, room_image) VALUES 
('SZ000001', 1, '专业电竞房1号', 'FPS/RTS', 4, 68.00, 1, '10:00:00', '23:00:00', '高端电竞设备，4人对战空间', 'PS5, Xbox Series X, 高配PC', '/images/rooms/esports-room1.jpg'),
('SZ000001', 1, '休闲娱乐房2号', '休闲/聚会', 6, 88.00, 1, '10:00:00', '23:00:00', '适合聚会团建，多种娱乐设备', 'Switch, 麻将机, KTV设备', '/images/rooms/leisure-room2.jpg'),
('SZ000001', 2, 'VR体验房', 'VR游戏', 2, 98.00, 1, '09:00:00', '22:00:00', '最新VR设备，沉浸式体验', 'Oculus Quest 2, HTC Vive', '/images/rooms/vr-room3.jpg');

-- 5. 用户数据（依赖 tenant）
INSERT INTO user_account (tenant_code, store_id, phone, name, status, avatar) VALUES 
('SZ000001', NULL, '13800001001', '张管理员', 0, '👨‍💼'),
('SZ000001', 1, '13800002001', '李店长', 0, '👨‍🔧'),
('SZ000001', NULL, '13800003001', '王客户', 0, '👤');

-- 6. 用户角色（依赖 tenant, user, role）
INSERT INTO user_role (tenant_code, user_id, role_id) VALUES 
('SZ000001', 1, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN')),
('SZ000001', 2, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='STORE_MANAGER')),
('SZ000001', 3, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='CUSTOMER'));

-- 7. 优惠券数据
INSERT INTO coupon (tenant_code, code, discount_amount, min_amount, valid_from, valid_to, remark) VALUES 
('SZ000001', 'WELCOME10', 10.00, 50.00, '2024-01-01 00:00:00', '2099-12-31 23:59:59', '新用户专享10元优惠券'),
('SZ000001', 'WEEKEND20', 20.00, 100.00, '2024-01-01 00:00:00', '2099-12-31 23:59:59', '周末特惠20元优惠券'),
('SZ000001', 'VIP50', 50.00, 200.00, '2024-01-01 00:00:00', '2099-12-31 23:59:59', 'VIP会员专享50元优惠券');

-- 8. 菜单数据
INSERT INTO menu (tenant_code, code, name, path, parent_id, icon, sort_order, remark) VALUES
  ('SZ000001','DASHBOARD','仪表盘','/dashboard', NULL, '🏠', 10, '首页'),
  ('SZ000001','ORDERS','订单管理','/orders', NULL, '📦', 20, '订单列表'),
  ('SZ000001','ROOMS','房间管理','/rooms', NULL, '🎮', 30, '房间列表'),
  ('SZ000001','ROLE_MANAGEMENT','角色管理','/roles', NULL, '👥', 40, '角色与权限管理'),
  ('SZ000001','USERS','用户管理','/users', NULL, '📇', 50, '用户管理'),
  ('SZ000001','SETTINGS','系统设置','/settings', NULL, '⚙️', 60, '租户设置');

-- 9. 角色-菜单映射（依赖 tenant, role, menu）
INSERT INTO role_menu (tenant_code, role_id, menu_id) VALUES
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='DASHBOARD')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='ROLE_MANAGEMENT')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='USERS')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='SETTINGS')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='STORE_MANAGER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='DASHBOARD')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='STORE_MANAGER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='ORDERS')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='STORE_MANAGER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='ROOMS')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='CUSTOMER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='DASHBOARD')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='CUSTOMER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='ORDERS')),
  ('SZ000001', (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='CUSTOMER'), (SELECT id FROM menu WHERE tenant_code='SZ000001' AND code='ROOMS'));
