**后端运行**

1. 确保已安装 JDK 17 和 Maven
2. 配置 MySQL，执行 `db/schema.sql` 创建数据库和表
3. 编辑 `backend/src/main/resources/application.yml` 填入正确的 DB 连接
4. 在 `backend/` 目录执行：

```bash
./mvnw spring-boot:run
```

**前端运行**

```bash
cd frontend
npm install
npm run dev
```

移动端 H5 页面：直接在浏览器中打开 `frontend/src/mobile/booking.html`，或部署到静态服务器并在微信内置浏览器中访问。