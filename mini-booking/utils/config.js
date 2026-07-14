// utils/config.js - API配置
const config = {
  // 后端API基础地址，开发环境使用本地地址
  // 微信小程序要求使用HTTPS，开发阶段可在开发者工具中勾选"不校验合法域名"
  baseUrl: 'http://localhost:8081',

  // 默认租户编码
  defaultTenantCode: 'SZ000001',

  // 请求超时时间（毫秒）
  timeout: 15000,
};

module.exports = config;
