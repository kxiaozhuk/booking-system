// pages/booking/booking-confirm.js
const app = getApp()
const api = require('../../utils/api')
const orderStorage = require('../../utils/order-storage')

Page({
  data: {
    orderId: null,
    order: {},
    store: {},
    paymentTime: ''
  },

  onLoad(options) {
    const orderId = parseInt(options.orderId)
    this.setData({ orderId })

    // 优先使用 booking 页面通过 pendingOrder 传递的数据
    const pendingData = app.globalData.pendingOrder
    if (pendingData && pendingData.order && pendingData.order.id === orderId) {
      this.setData({
        order: pendingData.order,
        store: pendingData.store || {}
      })
      app.globalData.pendingOrder = null
      this.updateNavTitle()
      return
    }

    // 兜底：从全局 orders 加载
    this.loadOrderDetail(orderId)
  },

  loadOrderDetail(orderId) {
    // 优先从 API 获取最新订单数据
    api.orders.detail(orderId).then(remoteOrder => {
      const order = {
        ...remoteOrder,
        storeId: remoteOrder.storeId || (app.globalData.pendingOrder && app.globalData.pendingOrder.order && app.globalData.pendingOrder.order.storeId)
      }
      const store = {
        id: order.storeId,
        name: order.storeName || '',
        phone: order.storePhone || ''
      }
      this.setData({ order, store })
      this.updateNavTitle()
      // 同时更新本地缓存
      orderStorage.upsertLocalOrder(order)
    }).catch(() => {
      // API 失败时从本地数据读取
      this.loadOrderFromLocal(orderId)
    })
  },

  // 从本地数据加载订单
  loadOrderFromLocal(orderId) {
    // 优先从全局内存查找
    const order = app.globalData.orders.find(o => o.id === orderId)
    if (order) {
      const store = {
        id: order.storeId,
        name: order.storeName || '',
        phone: order.storePhone || ''
      }
      this.setData({ order, store })
      this.updateNavTitle()
      return
    }
    // 再尝试从 Storage 查找
    const localOrder = orderStorage.findLocalOrder(orderId)
    if (localOrder) {
      const store = {
        id: localOrder.storeId,
        name: localOrder.storeName || '',
        phone: localOrder.storePhone || ''
      }
      this.setData({ order: localOrder, store })
      this.updateNavTitle()
      return
    }
    wx.showToast({ title: '订单不存在', icon: 'error' })
    setTimeout(() => wx.navigateBack(), 1500)
  },

  updateNavTitle() {
    wx.setNavigationBarTitle({ title: '订单详情' })
  },

  getStatusIcon(status) {
    const icons = {
      'PENDING_PAYMENT': '⏳',
      'PAID': '💰',
      'CONFIRMED': '🎮',
      'COMPLETED': '✅',
      'REFUNDED': '💸',
      'CANCELLED': '❌'
    }
    return icons[status] || '📋'
  },

  getStatusTitle(status) {
    const titles = {
      'PENDING_PAYMENT': '订单待付款',
      'PAID': '支付完成',
      'CONFIRMED': '预订可使用',
      'COMPLETED': '预订已完成',
      'REFUNDED': '已退款',
      'CANCELLED': '订单已取消'
    }
    return titles[status] || '订单状态未知'
  },

  getStatusDesc(status) {
    const descs = {
      'PENDING_PAYMENT': '您的订单已创建，请尽快完成付款',
      'PAID': '支付成功，请按时到店消费',
      'CONFIRMED': '预订可使用',
      'COMPLETED': '感谢您的使用，期待下次光临',
      'REFUNDED': '退款已完成，款项将在1-3个工作日内到账',
      'CANCELLED': '订单已取消，如有疑问请联系客服'
    }
    return descs[status] || ''
  },

  goToOrderList() {
    wx.switchTab({
      url: '/pages/orders/orders'
    })
  },

  goToStore() {
    wx.navigateTo({
      url: `/pages/store-detail/store-detail?id=${this.data.order.storeId}`
    })
  },

  contactStore() {
    if (this.data.store.phone) {
      wx.makePhoneCall({
        phoneNumber: this.data.store.phone,
        fail: () => {
          wx.showToast({
            title: '拨打失败',
            icon: 'error'
          })
        }
      })
    } else {
      wx.showToast({
        title: '店铺电话不可用',
        icon: 'error'
      })
    }
  },

  cancelOrder() {
    wx.showModal({
      title: '确认取消',
      content: '确定要取消这个订单吗？取消后无法恢复。',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...', mask: true })
          api.orders.updateStatus(this.data.orderId, 'CANCELLED').then(() => {
            wx.hideLoading()
            this.updateLocalOrderAfterApi('CANCELLED', { cancelTime: new Date().toISOString(), cancelReason: '用户取消' })
            wx.showToast({ title: '订单已取消', icon: 'success' })
          }).catch(() => {
            wx.hideLoading()
            // API 失败时本地更新
            this.updateLocalOrderAfterApi('CANCELLED', { cancelTime: new Date().toISOString(), cancelReason: '用户取消' })
            wx.showToast({ title: '订单已取消（本地）', icon: 'success' })
          })
        }
      }
    })
  },

  // 申请退款
  requestRefund() {
    wx.showModal({
      title: '申请退款',
      content: '确定要申请退款吗？退款需要店长确认。',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '申请中...' })
          api.orders.updateStatus(this.data.orderId, 'PENDING_REFUND').then(() => {
            wx.hideLoading()
            this.updateLocalOrderAfterApi('PENDING_REFUND', { refundRequestTime: new Date().toISOString() })
            wx.showModal({
              title: '退款申请',
              content: '退款申请已提交，店长同意后将自动退款',
              showCancel: false,
              confirmText: '确定'
            })
          }).catch(() => {
            // API 不可用时，本地模拟申请退款
            wx.hideLoading()
            wx.showModal({
              title: '退款申请',
              content: '退款申请已提交（本地），店长同意后将自动退款',
              showCancel: false,
              confirmText: '确定',
              success: () => {
                setTimeout(() => {
                  this.processRefundLocal()
                }, 2000)
              }
            })
          })
        }
      }
    })
  },

  // 处理退款（本地模拟）
  processRefundLocal() {
    this.updateLocalOrderAfterApi('REFUNDED', {
      refundTime: new Date().toISOString(),
      refundReason: '用户申请退款'
    })
    wx.showToast({ title: '退款成功', icon: 'success' })
  },

  // 处理退款（API回调时使用）
  processRefund() {
    api.orders.updateStatus(this.data.orderId, 'REFUNDED').then(() => {
      this.updateLocalOrderAfterApi('REFUNDED', {
        refundTime: new Date().toISOString(),
        refundReason: '用户申请退款'
      })
      wx.showToast({ title: '退款成功', icon: 'success' })
    }).catch(() => {
      // 本地降级
      this.processRefundLocal()
    })
  },

  // 到店核销（管理员操作）
  checkInOrder() {
    const isAdmin = app.isAdmin()
    if (!isAdmin) {
      wx.showToast({ title: '只有管理员可以核销', icon: 'error' })
      return
    }

    wx.showModal({
      title: '确认核销',
      content: '确认用户已到店，完成核销？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '核销中...', mask: true })
          api.orders.updateStatus(this.data.orderId, 'IN_USE').then(() => {
            wx.hideLoading()
            this.updateLocalOrderAfterApi('IN_USE', { checkInTime: new Date().toISOString() })
            wx.showToast({ title: '核销成功', icon: 'success' })
          }).catch(() => {
            wx.hideLoading()
            this.updateLocalOrderAfterApi('IN_USE', { checkInTime: new Date().toISOString() })
            wx.showToast({ title: '核销成功（本地）', icon: 'success' })
          })
        }
      }
    })
  },

  // 继续支付
  continuePayment() {
    wx.navigateTo({
      url: `/pages/payment/payment?orderId=${this.data.orderId}`
    })
  },

  // API 调用后更新本地订单（同步全局内存 + Storage）
  updateLocalOrderAfterApi(newStatus, extra = {}) {
    const orders = app.globalData.orders
    const orderIndex = orders.findIndex(o => o.id === this.data.orderId)
    
    if (orderIndex !== -1) {
      orders[orderIndex] = { ...orders[orderIndex], status: newStatus, ...extra }
    }
    
    this.setData({
      'order.status': newStatus
    })
    
    // 持久化到 Storage
    app.syncOrders()
  },

  // 旧版兼容方法（供外部直接调用，本质上同 updateLocalOrderAfterApi）
  updateOrderStatus(newStatus, reason = '') {
    const extra = {}
    if (newStatus === 'CANCELLED') {
      extra.cancelTime = new Date().toISOString()
      extra.cancelReason = reason
    } else if (newStatus === 'COMPLETED') {
      extra.completeTime = new Date().toISOString()
      extra.completeReason = reason
    }

    wx.showLoading({ title: '处理中...', mask: true })
    api.orders.updateStatus(this.data.orderId, newStatus).then(() => {
      wx.hideLoading()
      this.updateLocalOrderAfterApi(newStatus, extra)
      wx.showToast({ title: '操作成功', icon: 'success' })
    }).catch(() => {
      wx.hideLoading()
      this.updateLocalOrderAfterApi(newStatus, extra)
      wx.showToast({ title: '操作成功（本地）', icon: 'success' })
    })
  },

  getStatusText(status) {
    const statusTexts = {
      'PENDING_PAYMENT': '待付款',
      'PAID': '已支付',
      'CONFIRMED': '可使用',
      'COMPLETED': '已完成',
      'REFUNDED': '已退款',
      'CANCELLED': '已取消'
    }
    return statusTexts[status] || '未知状态'
  },

  onShareAppMessage() {
    return {
      title: `我在${this.data.order.storeName}预订了${this.data.order.roomName}`,
      path: `/pages/booking/booking-confirm?orderId=${this.data.orderId}`
    }
  }
})