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
          if (res.confirm) wx.navigateTo({ url: '/pages/login/login' })
          else wx.switchTab({ url: '/pages/index/index' })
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

    // 优先从本地读取订单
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

    // 无本地订单时直接显示空状态，不调 API（避免失败 toast 影响体验）
    this.setData({ orders: [], filteredOrders: [], empty: true, loading: false })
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
            this.loadOrders()
          }).catch(() => wx.showToast({ title: '取消失败', icon: 'none' }))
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
  }
})
