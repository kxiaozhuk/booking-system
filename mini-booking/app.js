// app.js
const api = require('./utils/api')
const orderStorage = require('./utils/order-storage')

App({
  globalData: {
    // 用户信息
    currentUser: null,
    userRole: null, // 'CUSTOMER', 'STORE_MANAGER', 'TENANT_ADMIN'
    token: null,

    // 缓存数据（减少API请求）
    storesCache: null,
    roomsCache: {},

    // 订单列表（内存数据，API 优先，本地 Storage 做备份）
    orders: [],

    // 待确认订单数据（booking → booking-confirm 传递）
    pendingOrder: null,
  },

  onLaunch() {
    // 检查登录状态
    this.checkLoginStatus()
    // 从本地持久化恢复订单数据
    this.restoreOrders()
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

  // 从 Storage 恢复订单数据
  restoreOrders() {
    const localOrders = orderStorage.getLocalOrders()
    if (localOrders.length > 0) {
      this.globalData.orders = localOrders
    }
  },

  // 同步订单到本地持久化
  syncOrders() {
    orderStorage.saveLocalOrders(this.globalData.orders)
  },

  // 登录方法
  login(userInfo, token) {
    this.globalData.currentUser = userInfo
    this.globalData.userRole = userInfo.role
    this.globalData.token = token
    wx.setStorageSync('token', token)
    wx.setStorageSync('currentUser', userInfo)
    // 登录后尝试从后端同步订单
    this.syncOrdersFromServer()
  },

  // 退出登录
  logout() {
    this.globalData.currentUser = null
    this.globalData.userRole = null
    this.globalData.token = null
    this.globalData.storesCache = null
    this.globalData.roomsCache = {}
    this.globalData.orders = []
    wx.removeStorageSync('token')
    wx.removeStorageSync('currentUser')
    // 退出时不清除订单 Storage，用户重新登录后可以同步
  },

  // 从服务器同步订单数据
  syncOrdersFromServer(params = {}) {
    if (!this.globalData.token) return Promise.resolve([])
    return api.orders.list(params).then(remoteOrders => {
      const orders = Array.isArray(remoteOrders) ? remoteOrders : []
      this.globalData.orders = orderStorage.mergeOrders(orders)
      orderStorage.clearSyncPending()
      return this.globalData.orders
    }).catch(() => {
      // API 失败时，从本地 Storage 恢复
      const localOrders = orderStorage.getLocalOrders()
      if (localOrders.length > 0) {
        this.globalData.orders = localOrders
      }
      return this.globalData.orders
    })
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
