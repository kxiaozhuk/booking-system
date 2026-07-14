-- MySQL 建表脚本：主机游戏房间预订系统

CREATE DATABASE IF NOT EXISTS game_booking DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE game_booking;

-- 租户表
CREATE TABLE tenant (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  code VARCHAR(8) NOT NULL COMMENT '租户编码',
  name VARCHAR(128) NOT NULL COMMENT '租户名称',
  contact VARCHAR(64) COMMENT '联系人',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  status TINYINT DEFAULT 0 COMMENT '状态：0=启用,1=禁用',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  UNIQUE KEY uk_tenant_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='租户表';

-- 店铺表
CREATE TABLE store (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  name VARCHAR(128) NOT NULL COMMENT '店铺名称',
  address VARCHAR(256) COMMENT '店铺地址',
  phone VARCHAR(32) COMMENT '联系电话',
  open_time TIME DEFAULT '10:00:00' COMMENT '营业开始时间',
  close_time TIME DEFAULT '22:00:00' COMMENT '营业结束时间',
  status TINYINT DEFAULT 0 COMMENT '状态：0=营业,1=休息/关闭',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  description VARCHAR(512) DEFAULT NULL COMMENT '店铺描述',
  album_dir VARCHAR(256) DEFAULT NULL COMMENT '店铺相册目录路径',
  INDEX idx_tenant (tenant_code,id),
  CONSTRAINT fk_store_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='店铺表';

-- 房间表
CREATE TABLE room (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  store_id BIGINT NOT NULL COMMENT '所属店铺ID',
  name VARCHAR(128) NOT NULL COMMENT '房间名称',
  game_type VARCHAR(64) COMMENT '游戏类型',
  capacity INT DEFAULT 4 COMMENT '容纳人数',
  hourly_price DECIMAL(10,2) DEFAULT 50.00 COMMENT '按小时基础价',
  status TINYINT DEFAULT 1 COMMENT '状态：1=空闲,2=已预订,3=使用中,4=不可订',
  available_start TIME DEFAULT '00:00:00' COMMENT '可用开始时间',
  available_end TIME DEFAULT '23:59:59' COMMENT '可用结束时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  description VARCHAR(512) DEFAULT NULL COMMENT '房间描述',
  equipment VARCHAR(512) DEFAULT NULL COMMENT '设备清单',
  room_image VARCHAR(512) DEFAULT NULL COMMENT '房间图片URL',
  INDEX idx_tenant_store (tenant_code, store_id),
  CONSTRAINT fk_room_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE,
  CONSTRAINT fk_room_store FOREIGN KEY (store_id) REFERENCES store(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='房间表';

-- 用户表（包含管理用户与客户）
CREATE TABLE user_account (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) DEFAULT NULL COMMENT '租户编码',
  store_id BIGINT DEFAULT NULL COMMENT '关联店铺ID（店长关联店铺）',
  phone VARCHAR(32) DEFAULT NULL COMMENT '手机号码',
  wx_openid VARCHAR(128) DEFAULT NULL COMMENT '微信OpenID',
  password VARCHAR(256) DEFAULT NULL COMMENT '登录密码',
  name VARCHAR(64) COMMENT '用户姓名',
  status TINYINT DEFAULT 0 COMMENT '状态：0=正常,1=禁用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  avatar VARCHAR(512) DEFAULT NULL COMMENT '头像URL',
  UNIQUE KEY uk_phone (tenant_code, phone),
  INDEX idx_tenant (tenant_code),
  INDEX idx_store (store_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户账户表';

-- 订单表
CREATE TABLE booking_order (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  order_no VARCHAR(64) NOT NULL UNIQUE COMMENT '订单号',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  store_id BIGINT NOT NULL COMMENT '店铺ID',
  room_id BIGINT NOT NULL COMMENT '房间ID',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  end_time DATETIME NOT NULL COMMENT '结束时间',
  hours INT NOT NULL COMMENT '预订小时数',
  price_per_hour DECIMAL(10,2) NOT NULL COMMENT '每小时价格',
  discount_amount DECIMAL(10,2) DEFAULT 0.00 COMMENT '优惠金额',
  coupon_code VARCHAR(64) DEFAULT NULL COMMENT '优惠券码',
  total_amount DECIMAL(10,2) NOT NULL COMMENT '总金额',
  pay_method VARCHAR(32) DEFAULT NULL COMMENT '支付方式',
  pay_time DATETIME DEFAULT NULL COMMENT '支付时间',
  status VARCHAR(32) DEFAULT 'PENDING_SUBMIT' COMMENT '订单状态',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  INDEX idx_tenant_store (tenant_code,store_id),
  INDEX idx_tenant_room (tenant_code,room_id),
  INDEX idx_tenant_user (tenant_code,user_id),
  INDEX idx_order_room_status_time (tenant_code,room_id, status, start_time, end_time),
  CONSTRAINT fk_order_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE,
  CONSTRAINT fk_order_store FOREIGN KEY (store_id) REFERENCES store(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_room FOREIGN KEY (room_id) REFERENCES room(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预订订单表';

-- 简单优惠券表
CREATE TABLE coupon (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) DEFAULT NULL COMMENT '租户编码',
  code VARCHAR(64) NOT NULL UNIQUE COMMENT '优惠券编码',
  discount_amount DECIMAL(10,2) DEFAULT 0.00 COMMENT '优惠金额',
  min_amount DECIMAL(10,2) DEFAULT 0.00 COMMENT '最低消费金额',
  valid_from DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '有效期开始时间',
  valid_to DATETIME DEFAULT '2099-12-31 23:59:59' COMMENT '有效期结束时间',
  status TINYINT DEFAULT 0 COMMENT '状态：0=正常,1=禁用',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  INDEX idx_tenant (tenant_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='优惠券表';

-- 角色表（系统角色，可扩展）
CREATE TABLE role (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  name VARCHAR(64) NOT NULL COMMENT '角色名称',
  description VARCHAR(256) COMMENT '角色描述',
  status TINYINT DEFAULT 0 COMMENT '状态：-1=逻辑删除,0=正常',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  menu_list TEXT DEFAULT NULL COMMENT '菜单权限列表（JSON数组）',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  INDEX idx_tenant (tenant_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色表';
-- role now belongs to a tenant (tenant_code). For global system roles avoid relying on SUPER_ADMIN.

-- 用户角色映射表（多对多）
CREATE TABLE user_role (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  user_id BIGINT NOT NULL COMMENT '用户ID',
  role_id BIGINT NOT NULL COMMENT '角色ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  created_by BIGINT COMMENT '创建人ID',
  updated_by BIGINT COMMENT '更新人ID',
  status TINYINT DEFAULT 0 COMMENT '状态：-1=逻辑删除,0=正常',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  INDEX idx_tenant_user (tenant_code,user_id),
  INDEX idx_tenant_role (tenant_code,role_id),
  CONSTRAINT fk_userrole_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE,
  CONSTRAINT fk_userrole_user FOREIGN KEY (user_id) REFERENCES user_account(id) ON DELETE CASCADE,
  CONSTRAINT fk_userrole_role FOREIGN KEY (role_id) REFERENCES role(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户角色映射表';

-- 初始化常用角色：为示例租户创建默认角色（每个租户上线时应创建三类角色）
INSERT INTO role (tenant_code, name, description) VALUES
  ('SZ000001','TENANT_ADMIN','租户管理员'),
  ('SZ000001','STORE_MANAGER','店铺店长'),
  ('SZ000001','CUSTOMER','客户');


-- 示例数据 - 基于 app.js 模拟数据
INSERT INTO tenant (code, name, contact) VALUES ('SZ000001','娱乐集团','owner@example.com');

INSERT INTO store (tenant_code, name, address, phone, open_time, close_time, status, description, album_dir) VALUES 
('SZ000001', '电竞时代旗舰店', '北京市朝阳区三里屯太古里', '010-12345678', '10:00:00', '23:00:00', 0, '专业电竞设备，舒适游戏环境。提供最新款电竞主机，高端显卡配置，专业机械键盘，为玩家打造沉浸式游戏体验。我们还提供24小时不间断服务，满足各类玩家的需求。', '/albums/store1'),
('SZ000001', '游戏世界体验店', '北京市海淀区中关村', '010-87654321', '09:00:00', '23:00:00', 0, '多样化游戏选择，优质服务。我们拥有各类主流游戏平台，包括PS5、Xbox Series X、Switch等。店内环境优雅，服务周到，是朋友聚会、团队建设的理想场所。', '/albums/store2');

INSERT INTO room (tenant_code, store_id, name, game_type, capacity, hourly_price, status, available_start, available_end, description, equipment, room_image) VALUES 
('SZ000001', 1, '专业电竞房1号', 'FPS/RTS', 4, 68.00, 1, '10:00:00', '23:00:00', '高端电竞设备，4人对战空间', 'PS5, Xbox Series X, 高配PC', '/images/rooms/esports-room1.jpg'),
('SZ000001', 1, '休闲娱乐房2号', '休闲/聚会', 6, 88.00, 1, '10:00:00', '23:00:00', '适合聚会团建，多种娱乐设备', 'Switch, 麻将机, KTV设备', '/images/rooms/leisure-room2.jpg'),
('SZ000001', 2, 'VR体验房', 'VR游戏', 2, 98.00, 1, '09:00:00', '22:00:00', '最新VR设备，沉浸式体验', 'Oculus Quest 2, HTC Vive', '/images/rooms/vr-room3.jpg');

-- 用户账户数据
INSERT INTO user_account (tenant_code, store_id, phone, name, status, avatar) VALUES 
('SZ000001', NULL, '13800001001', '张管理员', 0, '👨‍💼'),
('SZ000001', 1, '13800002001', '李店长', 0, '👨‍🔧'),
('SZ000001', NULL, '13800003001', '王客户', 0, '👤');

-- 为用户分配角色
INSERT INTO user_role (tenant_code, user_id, role_id) VALUES 
('SZ000001', 1, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='TENANT_ADMIN')),
('SZ000001', 2, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='STORE_MANAGER')),
('SZ000001', 3, (SELECT id FROM role WHERE tenant_code='SZ000001' AND name='CUSTOMER'));

-- 示例优惠券数据
INSERT INTO coupon (tenant_code, code, discount_amount, min_amount, valid_from, valid_to, remark) VALUES 
('SZ000001', 'WELCOME10', 10.00, 50.00, '2024-01-01 00:00:00', '2024-12-31 23:59:59', '新用户专享10元优惠券'),
('SZ000001', 'WEEKEND20', 20.00, 100.00, '2024-01-01 00:00:00', '2024-12-31 23:59:59', '周末特惠20元优惠券'),
('SZ000001', 'VIP50', 50.00, 200.00, '2024-01-01 00:00:00', '2024-12-31 23:59:59', 'VIP会员专享50元优惠券');

-- 示例订单数据
INSERT INTO booking_order (order_no, tenant_code, store_id, room_id, user_id, start_time, end_time, hours, price_per_hour, discount_amount, coupon_code, total_amount, status, remark) VALUES 
('BO20241223001', 'SZ000001', 1, 1, 3, '2024-12-23 14:00:00', '2024-12-23 16:00:00', 2, 68.00, 10.00, 'WELCOME10', 126.00, 'CONFIRMED', '王客户预订电竞房，使用新用户优惠券'),
('BO20241223002', 'SZ000001', 2, 3, 3, '2024-12-23 10:00:00', '2024-12-23 12:00:00', 2, 98.00, 0.00, NULL, 196.00, 'PAID', '王客户预订VR体验房，无优惠券'),
('BO20241223003', 'SZ000001', 1, 2, 3, '2024-12-23 18:00:00', '2024-12-23 21:00:00', 3, 88.00, 20.00, 'WEEKEND20', 244.00, 'PENDING_CONFIRM', '王客户预订休闲娱乐房，使用周末优惠券');

-- 菜单表与角色菜单关联表，用于基于角色控制菜单访问权限
CREATE TABLE menu (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) DEFAULT NULL COMMENT '租户编码',
  code VARCHAR(64) NOT NULL UNIQUE COMMENT '菜单编码',
  name VARCHAR(128) NOT NULL COMMENT '菜单名称',
  path VARCHAR(256) COMMENT '菜单路径',
  parent_id BIGINT DEFAULT NULL COMMENT '父菜单ID',
  icon VARCHAR(64) DEFAULT NULL COMMENT '菜单图标',
  sort_order INT DEFAULT 0 COMMENT '排序，值越小越靠前',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  remark VARCHAR(512) DEFAULT NULL COMMENT '备注信息',
  INDEX idx_tenant (tenant_code),
  CONSTRAINT fk_menu_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='菜单表';

CREATE TABLE role_menu (
  id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '主键ID',
  tenant_code VARCHAR(8) NOT NULL COMMENT '租户编码',
  role_id BIGINT NOT NULL COMMENT '角色ID',
  menu_id BIGINT NOT NULL COMMENT '菜单ID',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  CONSTRAINT fk_rolemenu_tenant FOREIGN KEY (tenant_code) REFERENCES tenant(code) ON DELETE CASCADE,
  CONSTRAINT fk_rolemenu_role FOREIGN KEY (role_id) REFERENCES role(id) ON DELETE CASCADE,
  CONSTRAINT fk_rolemenu_menu FOREIGN KEY (menu_id) REFERENCES menu(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色菜单关联表';

-- 为示例租户插入默认菜单和角色-菜单映射
INSERT INTO menu (tenant_code, code, name, path, parent_id, icon, sort_order, remark) VALUES
  ('SZ000001','DASHBOARD','仪表盘','/dashboard', NULL, '🏠', 10, '首页'),
  ('SZ000001','ORDERS','订单管理','/orders', NULL, '📦', 20, '订单列表'),
  ('SZ000001','ROOMS','房间管理','/rooms', NULL, '🎮', 30, '房间列表'),
  ('SZ000001','ROLE_MANAGEMENT','角色管理','/roles', NULL, '👥', 40, '角色与权限管理'),
  ('SZ000001','USERS','用户管理','/users', NULL, '📇', 50, '用户管理'),
  ('SZ000001','SETTINGS','系统设置','/settings', NULL, '⚙️', 60, '租户设置');

-- 使用子查询根据 role.name 与 menu.code 生成 role_menu 记录，保证顺序无关性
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
