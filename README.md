# 主机游戏房间预订系统（SaaS）

多租户架构的主机游戏房间预订平台，包含后端管理、微信小程序客户端、数据库模型。

---

## 项目结构

```
booking-system/
├── backend/                    # Spring Boot 后端
│   ├── src/main/java/.../
│   │   ├── controller/         # REST API 控制器
│   │   ├── entity/             # 数据实体（映射数据库表）
│   │   ├── mapper/             # MyBatis-Plus Mapper
│   │   ├── service/            # 业务服务层
│   │   ├── security/           # Spring Security + JWT 认证
│   │   ├── interceptor/        # 多租户 SQL 拦截器
│   │   ├── dto/                # 数据传输对象
│   │   └── config/             # CORS 等配置
│   └── src/main/resources/
│       ├── application.yml     # 应用配置
│       ├── schema-h2.sql       # H2 建表脚本（开发用）
│       └── data-h2.sql         # H2 种子数据（开发用）
├── mini-booking/               # 微信小程序前端
│   ├── pages/                  # 页面（17个）
│   ├── components/             # 组件（store-card, room-card）
│   ├── utils/                  # 工具（api.js, config.js, auth.js）
│   └── images/                 # 图片资源
├── db/
│   └── schema.sql              # MySQL 建表脚本 + 种子数据（生产用）
└── docs/
    └── design.md               # 设计文档
```

---

## 技术栈

| 层级 | 技术 |
|------|------|
| **后端框架** | Spring Boot 2.7.18 |
| **ORM** | MyBatis-Plus 3.4.2 |
| **开发数据库** | H2（内存数据库，零安装） |
| **生产数据库** | MySQL 8.0 |
| **安全** | Spring Security + JWT (jjwt 0.10.7) |
| **前端** | 微信小程序（WeUI 组件库） |
| **构建工具** | Maven 3.6+ / Java 8 |

---

## 数据库模型

共 9 张业务表：

| 表名 | 说明 |
|------|------|
| `tenant` | 租户（集团） |
| `store` | 店铺 |
| `room` | 房间/游戏室 |
| `user_account` | 用户账号 |
| `booking_order` | 预订订单 |
| `coupon` | 优惠券 |
| `role` | 角色 |
| `user_role` | 用户-角色映射 |
| `menu` | 菜单权限 |
| `role_menu` | 角色-菜单映射 |

---

## 🚀 前后端联调启动步骤

### 前置要求

- Java 8+
- Maven 3.6+
- 微信开发者工具（[下载](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)）

---

### 1. 启动后端（打开终端窗口）

```bash
cd backend

# 杀掉旧进程（如有）
pkill -f "game-booking"

# 编译打包并启动（使用 H2 内存数据库，无需安装 MySQL）
mvn clean package -DskipTests -q && java -jar target/game-booking-0.0.1-SNAPSHOT.jar
```

看到 `Started Application in X seconds` 即表示启动成功，端口：**8081**。

> **注意**：开发环境使用 H2 内存数据库，每次重启数据会重置为种子数据。切换到 MySQL 请参考下方 [生产环境配置](#生产环境配置)。

**验证后端是否启动成功：**

```bash
# 测试发送验证码接口
curl -X POST http://localhost:8081/api/auth/send-code \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800003001"}'

# 预期返回：{"success":true,"message":"验证码已发送（测试验证码: 123456）"}
```

```bash
# 测试登录接口
curl -X POST http://localhost:8081/api/auth/phone-login \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800003001","code":"123456","tenantCode":"SZ000001"}'

# 预期返回：{"token":"eyJ...","expiresIn":3600,"user":{...}}
```

---

### 2. 启动微信小程序前端

1. 打开 **微信开发者工具**
2. 点击「导入项目」→ 选择目录 `mini-booking`
3. AppID 可使用「测试号」
4. 在菜单栏 **「详情 → 本地设置」** 中勾选：
   > ✅ **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**
5. 点击「编译」按钮运行

---

### 3. 联调测试

在小程序中操作以下流程：

| 步骤 | 操作 | 预期结果 |
|------|------|----------|
| ① 登录 | 手机号 `13800003001`，验证码 `123456` | 登录成功，进入首页 |
| ② 浏览 | 首页展示「电竞时代旗舰店」等 2 家店铺 | 可看到店铺卡片 |
| ③ 选店 | 点击店铺进入详情 | 看到房间列表（专业电竞房1号等） |
| ④ 预订 | 选择房间 → 选择时间 → 填写信息 → 提交 | 创建订单成功 |
| ⑤ 支付 | 在订单页点击支付 → 选择支付方式 → 确认支付 | 支付完成（模拟） |
| ⑥ 订单 | 切换到「订单」Tab | 看到已支付的订单 |

---

## 📋 测试账号

| 角色 | 手机号 | 权限范围 |
|------|--------|----------|
| **管理员** | `13800001001` | 店铺管理、房间管理、订单管理、用户管理 |
| **店长** | `13800002001` | 本店房间管理、本店订单管理 |
| **客户** | `13800003001` | 浏览店铺/房间、预订、查看自己订单 |

> 验证码统一使用：**123456**

---

## 📡 API 接口一览

所有认证接口无需 Token，其余接口需在 Header 中携带 `Authorization: Bearer <token>`。

### 认证

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|:----:|
| POST | `/api/auth/send-code` | 发送验证码 | 否 |
| POST | `/api/auth/phone-login` | 手机号+验证码登录 | 否 |
| POST | `/api/auth/wx-login` | 微信登录 | 否 |

### 店铺

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/stores` | 店铺列表 |
| GET | `/api/stores/{id}` | 店铺详情 |
| POST | `/api/stores` | 新增店铺 |
| PUT | `/api/stores/{id}` | 更新店铺 |
| DELETE | `/api/stores/{id}` | 删除店铺 |

### 房间

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/rooms?storeId=` | 按店铺查询房间 |
| GET | `/api/rooms/{id}` | 房间详情 |
| POST | `/api/rooms` | 新增房间 |
| PUT | `/api/rooms/{id}` | 更新房间 |
| DELETE | `/api/rooms/{id}` | 删除房间 |

### 订单

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/orders` | 订单列表 |
| POST | `/api/orders` | 创建预订 |
| PUT | `/api/orders/{id}/status?status=xxx` | 状态变更 |

订单状态机：`PENDING_PAYMENT → PAID → CONFIRMED → IN_USE → COMPLETED`，任意状态均可 → `CANCELLED`

### 支付

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/pay/create` | 创建支付 |
| POST | `/api/pay/confirm` | 确认支付（模拟） |

### 优惠券

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/coupons` | 可用优惠券列表 |
| POST | `/api/coupons/validate` | 验证优惠券 |

---

## 🛠️ H2 数据库控制台（开发调试）

后端启动后，浏览器访问：**http://localhost:8081/h2-console**

| 配置项 | 值 |
|--------|-----|
| JDBC URL | `jdbc:h2:mem:game_booking` |
| 用户名 | `sa` |
| 密码 | 留空 |

点击 Connect 即可查看数据库所有表和种子数据。

---

## 生产环境配置

切换到 MySQL 数据库：

1. 在 MySQL 中执行 `db/schema.sql`
2. 修改 `backend/src/main/resources/application.yml`：

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/game_booking?useUnicode=true&characterEncoding=utf8&serverTimezone=UTC
    username: root
    password: your_password
    driver-class-name: com.mysql.cj.jdbc.Driver
  sql:
    init:
      mode: never  # 关闭自动初始化，使用 MySQL schema.sql
```

3. 微信小程序 `utils/config.js` 中 `baseUrl` 改为服务器域名（需 HTTPS）。

---

## 设计文档

详见 `docs/design.md`。
