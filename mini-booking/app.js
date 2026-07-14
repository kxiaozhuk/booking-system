// app.js
const api = require('./utils/api')

App({
  globalData: {
    // 用户信息
    currentUser: null,
    userRole: null, // 'CUSTOMER', 'STORE_MANAGER', 'TENANT_ADMIN'
    token: null,

    // 缓存数据（减少API请求）
    storesCache: null,
    roomsCache: {},

    // 订单列表
    orders: [],

    // 订单ID计数器
    nextOrderId: 1,

    // 待确认订单数据（booking → booking-confirm 传递）
    pendingOrder: null,
  },

  onLaunch() {
    // 检查登录状态
    this.checkLoginStatus()
  },

  checkLoginStatus() {
    const token = wx.getStorageSync('token')
    const currentUser = wx.getStorageSync('currentUser')
    if (token && currentUser) {
      this.globalData.token = token
      this.globalData.currentUser = currentUser
      // 规范化角色为大写
      const role = (currentUser.role || '').toUpperCase()
      currentUser.role = role
      this.globalData.userRole = role
    }
  },

  // 登录方法
  login(userInfo, token) {
    this.globalData.currentUser = userInfo
    this.globalData.userRole = userInfo.role
    this.globalData.token = token
    wx.setStorageSync('token', token)
    wx.setStorageSync('currentUser', userInfo)
  },

  // 退出登录
  logout() {
    this.globalData.currentUser = null
    this.globalData.userRole = null
    this.globalData.token = null
    this.globalData.storesCache = null
    this.globalData.roomsCache = {}
    wx.removeStorageSync('token')
    wx.removeStorageSync('currentUser')
  },

  // 检查管理员权限
  isAdmin() {
    const role = this.globalData.userRole
    return role === 'TENANT_ADMIN' || role === 'STORE_MANAGER'
  },

  isTenantAdmin() {
    return this.globalData.userRole === 'TENANT_ADMIN'
  },

  isStoreManager() {
    return this.globalData.userRole === 'STORE_MANAGER'
  },
})
