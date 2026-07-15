// pages/orders/orders.js
const app = getApp()
const api = require('../../utils/api')
const { getOrderStatusText, formatTimeDisplay, formatAmount } = require('../../utils/status-utils')

Page({
  data: {
    currentUser: null,
    orders: [],
    currentTab: 'all',
    tabs: [
      { key: 'all', label: '全部' },
      { key: 'PENDING_PAYMENT', label: '待付款' },
      { key: 'PAID', label: '已付款' },
      { key: 'CONFIRMED', label: '已确认' },
      { key: 'COMPLETED', label: '已完成' },
      { key: 'CANCELLED', label: '已取消' }
    ],
    loading: false,
    empty: false
  },

  onLoad() {
    if (!app.globalData.currentUser) {
      wx.showModal({
        title: '请先登录',
        content: '登录后查看订单',
        success: (res) => {
          if (res.confirm) {
            wx.setStorageSync('loginRedirect', '/pages/orders/orders')
            wx.navigateTo({ url: '/pages/login/login' })
          } else wx.switchTab({ url: '/pages/index/index' })
        }
      })
      return
    }
    this.loadOrders()
  },

  onShow() {
    if (app.globalData.currentUser) this.loadOrders()
  },

  loadOrders() {
    this.setData({ loading: true, empty: false })

    const currentUser = app.globalData.currentUser
    const params = {}
    if (currentUser) {
      params.userId = currentUser.id
    }

    // 优先从 API 加载
    api.orders.list(params).then(remoteOrders => {
      const orders = Array.isArray(remoteOrders) ? remoteOrders : []
      if (orders.length > 0) {
        // 后端返回的数组按时间倒序
        orders.sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.createTime ? new Date(a.createTime).getTime() : 0)
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.createTime ? new Date(b.createTime).getTime() : 0)
          return timeB - timeA
        })
      }
      const enrichedOrders = orders.map(o => ({
        ...o,
        statusText: getOrderStatusText(o.status),
        displayTime: formatTimeDisplay(o.startTime, o.endTime),
        displayAmount: formatAmount(o.totalPrice || o.totalAmount)
      }))
      app.globalData.orders = enrichedOrders
      app.syncOrders()
      const filteredOrders = this.filterOrders(enrichedOrders)
      this.setData({ orders: enrichedOrders, filteredOrders, empty: filteredOrders.length === 0, loading: false })
    }).catch(() => {
      // API 失败时，从本地 Storage 读取作为降级
      const localOrders = app.globalData.orders || []
      if (localOrders.length > 0) {
        const orderList = [...localOrders].sort((a, b) => {
          return (b.createTime ? new Date(b.createTime).getTime() : 0) -
                 (a.createTime ? new Date(a.createTime).getTime() : 0)
        })
        const enrichedOrders = orderList.map(o => ({
          ...o,
          statusText: getOrderStatusText(o.status),
          displayTime: formatTimeDisplay(o.startTime, o.endTime),
          displayAmount: formatAmount(o.totalPrice || o.totalAmount)
        }))
        const filteredOrders = this.filterOrders(enrichedOrders)
        this.setData({ orders: enrichedOrders, filteredOrders, empty: filteredOrders.length === 0, loading: false })
        return
      }

      // 无本地订单时显示空状态
      this.setData({ orders: [], filteredOrders: [], empty: true, loading: false })
    })
  },

  filterOrders(orders) {
    const tab = this.data.currentTab
    return tab === 'all' ? orders : orders.filter(o => o.status === tab)
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    const filteredOrders = this.filterOrders(this.data.orders)
    this.setData({ currentTab: tab, filteredOrders, empty: filteredOrders.length === 0 })
  },

  viewDetail(e) {
    wx.navigateTo({ url: `/pages/booking/booking-confirm?orderId=${e.currentTarget.dataset.id}` })
  },

  payOrder(e) {
    const o = e.currentTarget.dataset.order
    wx.navigateTo({ url: `/pages/payment/payment?orderId=${o.id}` })
  },

  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '取消订单',
      content: '确定要取消？',
      success: (res) => {
        if (res.confirm) {
          api.orders.updateStatus(orderId, 'CANCELLED').then(() => {
            wx.showToast({ title: '已取消', icon: 'success' })
            // 同步更新本地状态
            const order = app.globalData.orders.find(o => o.id === orderId)
            if (order) {
              order.status = 'CANCELLED'
              order.cancelTime = new Date().toISOString()
            }
            app.syncOrders()
            this.loadOrders()
          }).catch(() => {
            // API 失败，本地更新
            const order = app.globalData.orders.find(o => o.id === orderId)
            if (order) {
              order.status = 'CANCELLED'
              order.cancelTime = new Date().toISOString()
            }
            app.syncOrders()
            wx.showToast({ title: '已取消（本地）', icon: 'none' })
            this.loadOrders()
          })
        }
      }
    })
  },

  onPullDownRefresh() {
    this.loadOrders()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return { title: '我的订单', path: '/pages/orders/orders' }
  },

  goToHome() {
    wx.switchTab({ url: '/pages/index/index' })
  }
})
