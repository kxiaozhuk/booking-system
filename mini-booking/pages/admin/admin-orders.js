// pages/admin/admin-orders.js
const app = getApp()
const { getOrderStatusText } = require('../../utils/status-utils')

Page({
  data: {
    orders: [],
    filteredOrders: [],
    currentTab: 'all',
    stats: { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 },
    loading: true
  },

  onLoad() {
    this.checkAuth()
    this.loadOrders()
  },

  onShow() {
    if (app.isAdmin()) this.loadOrders()
  },

  checkAuth() {
    if (!app.isAdmin()) {
      wx.showModal({
        title: '权限不足',
        content: '您没有权限访问管理后台',
        showCancel: false,
        success: () => wx.switchTab({ url: '/pages/index/index' })
      })
    }
  },

  loadOrders() {
    this.setData({ loading: true })
    const orders = app.globalData.orders || []
    const currentUser = app.globalData.currentUser

    // 店长只看本店订单
    let filtered = orders
    if (currentUser && currentUser.role === 'STORE_MANAGER' && currentUser.storeId) {
      filtered = orders.filter(o => o.storeId === currentUser.storeId)
    }

    // 按创建时间倒序
    filtered.sort((a, b) => {
      return (b.createTime ? new Date(b.createTime).getTime() : 0) -
             (a.createTime ? new Date(a.createTime).getTime() : 0)
    })

    const enrichedOrders = filtered.map(order => ({
      ...order,
      statusText: getOrderStatusText(order.status),
      displayAmount: `¥${parseFloat(order.totalPrice || order.totalAmount || 0).toFixed(2)}`
    }))

    this.setData({ orders: enrichedOrders, loading: false })
    this.calculateStats(enrichedOrders)
    this.applyFilter()
  },

  calculateStats(orders) {
    this.setData({
      stats: {
        total: orders.length,
        pending: orders.filter(o => o.status === 'PENDING_PAYMENT' || o.status === 'PENDING_CONFIRM').length,
        confirmed: orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PAID' || o.status === 'IN_USE').length,
        completed: orders.filter(o => o.status === 'COMPLETED').length,
        cancelled: orders.filter(o => o.status === 'CANCELLED').length
      }
    })
  },

  applyFilter() {
    const tab = this.data.currentTab
    let filtered = this.data.orders

    switch (tab) {
      case 'pending':
        filtered = this.data.orders.filter(o => o.status === 'PENDING_PAYMENT' || o.status === 'PENDING_CONFIRM')
        break
      case 'confirmed':
        filtered = this.data.orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PAID' || o.status === 'IN_USE')
        break
      case 'completed':
        filtered = this.data.orders.filter(o => o.status === 'COMPLETED')
        break
      case 'cancelled':
        filtered = this.data.orders.filter(o => o.status === 'CANCELLED')
        break
    }

    this.setData({ filteredOrders: filtered })
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab })
    this.applyFilter()
  },

  confirmOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认订单',
      content: '确定要确认这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateLocalOrder(orderId, 'CONFIRMED', '已确认')
        }
      }
    })
  },

  completeOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '完成订单',
      content: '确定标记为已完成吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateLocalOrder(orderId, 'COMPLETED', '已完成')
        }
      }
    })
  },

  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消订单',
      content: '确定要取消这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          this.updateLocalOrder(orderId, 'CANCELLED', '已取消')
        }
      }
    })
  },

  updateLocalOrder(orderId, status, statusText) {
    const orders = app.globalData.orders
    const idx = orders.findIndex(o => o.id === orderId)
    if (idx !== -1) {
      orders[idx].status = status
      orders[idx].statusText = statusText
      wx.showToast({ title: '操作成功', icon: 'success' })
      this.loadOrders()
    } else {
      wx.showToast({ title: '订单不存在', icon: 'error' })
    }
  },

  viewDetail(e) {
    wx.navigateTo({ url: `/pages/booking/booking-confirm?orderId=${e.currentTarget.dataset.id}` })
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadOrders()
    wx.stopPullDownRefresh()
  }
})
