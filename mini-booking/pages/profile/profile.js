// pages/profile/profile.js
const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    currentUser: null,
    isAdmin: false,
    userInfo: {},
    roleText: '',
    roleClass: '',
    orderStats: {
      total: 0,
      pending: 0,
      confirmed: 0,
      completed: 0
    }
  },

  onLoad() {
    this.loadUserInfo()
  },

  onShow() {
    this.loadUserInfo()
  },

  loadUserInfo() {
    const currentUser = app.globalData.currentUser
    const roleTextMap = { 'TENANT_ADMIN': '管理员', 'STORE_MANAGER': '店长', 'CUSTOMER': '普通用户' }
    const roleClassMap = { 'TENANT_ADMIN': 'admin', 'STORE_MANAGER': 'manager', 'CUSTOMER': 'customer' }

    this.setData({
      currentUser: currentUser,
      isAdmin: app.isAdmin(),
      userInfo: currentUser || {},
      roleText: currentUser ? (roleTextMap[currentUser.role] || '用户') : '',
      roleClass: currentUser ? (roleClassMap[currentUser.role] || '') : ''
    })

    if (currentUser) {
      this.loadOrderStats()
    }
  },

  loadOrderStats() {
    // 优先从 API 获取统计数据
    api.orders.list({ userId: app.globalData.currentUser.id }).then(remoteOrders => {
      const orders = Array.isArray(remoteOrders) ? remoteOrders : []
      this.setData({ orderStats: this.calcStats(orders) })
    }).catch(() => {
      // API 失败时从本地计算
      const orders = app.globalData.orders || []
      this.setData({ orderStats: this.calcStats(orders) })
    })
  },

  calcStats(orders) {
    return {
      total: orders.length,
      pending: orders.filter(o => o.status === 'PENDING_PAYMENT').length,
      confirmed: orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PAID').length,
      completed: orders.filter(o => o.status === 'COMPLETED').length
    }
  },

  // WXML 绑定方法
  editProfile() {
    wx.showToast({ title: '编辑资料功能开发中', icon: 'none' })
  },

  navigateToMyBookings() {
    if (!this.checkLogin()) return
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  navigateToMyCoupons() {
    wx.showToast({ title: '优惠券功能开发中', icon: 'none' })
  },

  navigateToMyFavorites() {
    wx.showToast({ title: '收藏功能开发中', icon: 'none' })
  },

  navigateToAdminStores() {
    if (!this.checkAdmin()) return
    wx.navigateTo({ url: '/pages/admin/admin-stores' })
  },

  navigateToAdminRooms() {
    if (!this.checkAdmin()) return
    wx.navigateTo({ url: '/pages/admin/admin-rooms' })
  },

  navigateToAdminOrders() {
    if (!this.checkAdmin()) return
    wx.navigateTo({ url: '/pages/admin/admin-orders' })
  },

  navigateToAdminUsers() {
    if (!app.isTenantAdmin()) {
      wx.showToast({ title: '无权限', icon: 'error' })
      return
    }
    wx.navigateTo({ url: '/pages/admin/admin-users' })
  },

  navigateToStats() {
    wx.showToast({ title: '统计功能开发中', icon: 'none' })
  },

  navigateToSettings() {
    wx.showToast({ title: '设置功能开发中', icon: 'none' })
  },

  navigateToHelp() {
    wx.showModal({
      title: '帮助',
      content: '如有问题请联系客服',
      showCancel: false
    })
  },

  navigateToAbout() {
    wx.showModal({
      title: '关于',
      content: '主机游戏预订平台 v1.0',
      showCancel: false
    })
  },

  checkLogin() {
    if (!app.globalData.currentUser) {
      wx.showModal({
        title: '请先登录',
        content: '登录后才能使用此功能',
        success: (res) => {
          if (res.confirm) {
            wx.setStorageSync('loginRedirect', '/pages/profile/profile')
            wx.navigateTo({ url: '/pages/login/login' })
          }
        }
      })
      return false
    }
    return true
  },

  checkAdmin() {
    if (!app.isAdmin()) {
      wx.showToast({ title: '无管理员权限', icon: 'error' })
      return false
    }
    return true
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.logout()
          this.setData({
            currentUser: null,
            isAdmin: false,
            userInfo: {},
            roleText: '',
            orderStats: { total: 0, pending: 0, confirmed: 0, completed: 0 }
          })
          wx.showToast({ title: '已退出', icon: 'success' })
        }
      }
    })
  },

  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  onPullDownRefresh() {
    this.loadUserInfo()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: '主机游戏预订平台',
      path: '/pages/index/index'
    }
  }
})
