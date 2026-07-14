JWT 密钥与刷新策略说明

- 请勿在代码中硬编码 JWT signing secret 或私钥。改为从环境变量或专用密钥管理系统读取：
  - 例如，Spring 应用可通过 `spring.security.oauth2.resourceserver.jwt.jwk-set-uri` 或自定义 `JWT_SECRET` 环境变量注入。
- 推荐步骤：
  1. 在 `application.yml` 中使用 `${JWT_SECRET:}` 占位（确保生产环境注入真实值）。
  2. 在容器/部署平台使用安全存储（如 Kubernetes Secret / Azure Key Vault / AWS Secrets Manager）管理密钥。
- 过期与刷新策略：
  - 使用较短的 Access Token（例如 15 分钟）并配合 Refresh Token（较长）进行刷新。
  - Refresh Token 的使用应实现单次使用与撤销（存储在 DB 并记录已撤销令牌）。
  - 在实现刷新端点时，做好速率限制、防重放与登录失效处理。
