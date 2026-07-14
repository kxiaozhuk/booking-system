// pages/admin/order-manage/order-manage.js
const app = getApp()
const api = require('../../../utils/api')

Page({
  data: {
    currentTab: 'all', // refund, checkin, all
    refundOrders: [],
    checkinOrders: [],
    allOrders: [],
    loading: true
  },

  onLoad() {
    if (!app.isAdmin()) {
      wx.showModal({
        title: '权限不足',
        content: '只有管理员可以访问此页面',
        showCancel: false,
        success: () => wx.navigateBack()
      })
      return
    }
    this.loadOrders()
  },

  onShow() {
    if (app.isAdmin()) {
      this.loadOrders()
    }
  },

  loadOrders() {
    this.setData({ loading: true })

    const currentUser = app.globalData.currentUser
    const params = {}
    if (currentUser && currentUser.role === 'STORE_MANAGER' && currentUser.storeId) {
      params.storeId = currentUser.storeId
    }

    api.orders.list(params).then(orders => {
      const orderList = Array.isArray(orders) ? orders : []

      orderList.sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return timeB - timeA
      })

      const enrichedOrders = orderList.map(order => ({
        ...order,
        statusText: this.getStatusText(order.status),
        displayAmount: `¥${(order.totalAmount || 0).toFixed(2)}`,
        displayTime: this.formatTime(order.startTime, order.endTime)
      }))

      const refundOrders = enrichedOrders.filter(o => o.status === 'PENDING_PAYMENT' || o.status === 'PENDING_CONFIRM')
      const checkinOrders = enrichedOrders.filter(o => o.status === 'PAID' || o.status === 'CONFIRMED')
      const allOrders = enrichedOrders

      this.setData({
        refundOrders, checkinOrders, allOrders,
        loading: false
      })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab })
  },

  getStatusText(status) {
    const statusMap = {
      'PENDING_SUBMIT': '待提交', 'PENDING_PAYMENT': '待付款',
      'PAID': '已付款', 'PENDING_CONFIRM': '待确认',
      'CONFIRMED': '已确认', 'IN_USE': '使用中',
      'COMPLETED': '已完成', 'CANCELLED': '已取消'
    }
    return statusMap[status] || '未知'
  },

  formatTime(startTime, endTime) {
    if (!startTime || !endTime) return ''
    const start = (startTime.includes('T') ? startTime.split('T')[1].substring(0, 5) : startTime.substring(11, 16)) || ''
    const end = (endTime.includes('T') ? endTime.split('T')[1].substring(0, 5) : endTime.substring(11, 16)) || ''
    return `${start} - ${end}`
  },

  // 同意退款
  approveRefund(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认退款',
      content: '确定要同意退款吗？',
      success: (res) => {
        if (res.confirm) {
          api.orders.updateStatus(orderId, 'CANCELLED').then(() => {
            wx.showToast({ title: '退款成功', icon: 'success' })
            this.loadOrders()
          }).catch(() => {
            wx.showToast({ title: '操作失败', icon: 'error' })
          })
        }
      }
    })
  },

  // 确认核销
  confirmCheckin(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认核销',
      content: '请确认用户已到店？',
      success: (res) => {
        if (res.confirm) {
          api.orders.updateStatus(orderId, 'IN_USE').then(() => {
            wx.showToast({ title: '核销成功', icon: 'success' })
            this.loadOrders()
          }).catch(() => {
            wx.showToast({ title: '操作失败', icon: 'error' })
          })
        }
      }
    })
  },

  // 完成订单
  completeOrder(e) {
    const orderId = e.currentTarget.dataset.id
    wx.showModal({
      title: '完成订单',
      content: '确定此订单已完成？',
      success: (res) => {
        if (res.confirm) {
          api.orders.updateStatus(orderId, 'COMPLETED').then(() => {
            wx.showToast({ title: '已完成', icon: 'success' })
            this.loadOrders()
          }).catch(() => {
            wx.showToast({ title: '操作失败', icon: 'error' })
          })
        }
      }
    })
  }
})
