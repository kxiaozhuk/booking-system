// pages/payment/payment.js
const app = getApp()
const api = require('../../utils/api')

Page({
  data: {
    orderId: null,
    amount: 0,
    amountText: '0.00',
    orderNo: '',
    orderSummary: null,
    selectedPayment: 'wechat',
    showPassword: false,
    password: '',
    countdown: 300,
    countdownText: '5:00',
    paying: false
  },

  onLoad(options) {
    const orderId = parseInt(options.orderId)
    this.setData({ orderId })

    let order = (app.globalData.orders || []).find(o => o.id === orderId)
    if (!order && app.globalData.pendingOrder) {
      const pending = app.globalData.pendingOrder
      if (pending.order && pending.order.id === orderId) {
        order = pending.order
      }
    }
    if (order) {
      const amt = parseFloat(order.totalPrice || order.totalAmount) || 0
      this.setData({
        amount: amt,
        amountText: amt.toFixed(2),
        orderNo: order.orderNumber || order.orderNo || '',
        orderSummary: {
          storeName: order.storeName || '',
          roomName: order.roomName || '',
          bookingDate: order.bookingDate || '',
          startTime: order.startTime || '',
          endTime: order.endTime || '',
          duration: order.duration || 0,
          userCount: order.userCount || 0
        }
      })
    }

    this.startPaymentCountdown()
  },

  formatCountdown(s) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return m + ':' + (sec < 10 ? '0' : '') + sec
  },

  startPaymentCountdown() {
    this._paymentTimer = setInterval(() => {
      const countdown = this.data.countdown - 1
      this.setData({
        countdown,
        countdownText: this.formatCountdown(countdown)
      })
      if (countdown <= 0) {
        clearInterval(this._paymentTimer)
        this._paymentTimer = null
        this.setData({ paying: true, countdown: 0, countdownText: '0:00' })
        // 超时弹窗
        wx.showModal({
          title: '支付超时',
          content: '订单已超时，可返回订单列表重新支付',
          confirmText: '返回订单',
          cancelText: '关闭',
          success: (res) => {
            if (res.confirm) {
              wx.switchTab({ url: '/pages/orders/orders' })
            } else {
              wx.navigateBack()
            }
          }
        })
      }
    }, 1000)
  },

  onUnload() {
    if (this._paymentTimer) {
      clearInterval(this._paymentTimer)
      this._paymentTimer = null
    }
  },

  selectPayment(e) {
    this.setData({ selectedPayment: e.currentTarget.dataset.method })
  },

  proceedToPay() {
    if (this.data.selectedPayment === 'balance') {
      this.setData({ showPassword: true })
    } else {
      // 微信支付或支付宝
      this.processPayment()
    }
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value })
  },

  confirmPassword() {
    // 模拟密码验证（固定密码 123456）
    if (this.data.password !== '123456') {
      wx.showToast({ title: '密码错误', icon: 'error' })
      return
    }
    this.setData({ showPassword: false, password: '' })
    this.processPayment()
  },

  cancelPassword() {
    this.setData({ showPassword: false, password: '' })
  },

  processPayment() {
    this.setData({ paying: true })
    wx.showLoading({ title: '支付中...' })

    const payMethod = this.data.selectedPayment

    // 优先通过 API 完成支付
    api.payment.create(this.data.orderId, payMethod).then(payResult => {
      // 支付创建成功，确认支付
      return api.payment.confirm(this.data.orderId, payMethod)
    }).then(() => {
      // 通知后端支付完成
      return api.payment.notify(this.data.orderId, payMethod).catch(() => {})
    }).then(() => {
      wx.hideLoading()
      this.setData({ paying: false })

      // 更新全局订单状态
      const orders = app.globalData.orders || []
      const idx = orders.findIndex(o => o.id === this.data.orderId)
      if (idx !== -1) {
        orders[idx].status = 'PAID'
        orders[idx].statusText = '已付款'
        orders[idx].payTime = new Date().toISOString()
        orders[idx].payMethod = payMethod
      }
      app.syncOrders()

      if (this._paymentTimer) { clearInterval(this._paymentTimer); this._paymentTimer = null }
      wx.showToast({ title: '支付成功', icon: 'success', duration: 2000 })
      setTimeout(() => wx.switchTab({ url: '/pages/orders/orders' }), 2000)
    }).catch(() => {
      // API 不可用时，模拟支付（更新本地订单状态）
      wx.hideLoading()
      
      setTimeout(() => {
        this.setData({ paying: false })

        // 更新全局订单状态
        const orders = app.globalData.orders || []
        const idx = orders.findIndex(o => o.id === this.data.orderId)
        if (idx !== -1) {
          orders[idx].status = 'PAID'
          orders[idx].statusText = '已付款'
          orders[idx].payTime = new Date().toISOString()
          orders[idx].payMethod = payMethod
        }
        app.syncOrders()

        if (this._paymentTimer) { clearInterval(this._paymentTimer); this._paymentTimer = null }
        wx.showToast({ title: '支付成功（本地）', icon: 'success', duration: 2000 })
        setTimeout(() => wx.switchTab({ url: '/pages/orders/orders' }), 2000)
      }, 800)
    })
  },

  cancelPayment() {
    wx.showModal({
      title: '取消支付',
      content: '确定要取消支付吗？',
      success: (res) => {
        if (res.confirm) {
          wx.navigateBack()
        }
      }
    })
  }
})
