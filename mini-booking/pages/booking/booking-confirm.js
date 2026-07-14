// pages/booking/booking-confirm.js
const app = getApp()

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
    const order = app.globalData.orders.find(o => o.id === orderId)
    if (!order) {
      wx.showToast({ title: '订单不存在', icon: 'error' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    // 店铺信息从 order 自身提取（order 已包含 storeName/phone 等）
    const store = {
      id: order.storeId,
      name: order.storeName,
      phone: order.storePhone || ''
    }

    this.setData({ order, store })
    this.updateNavTitle()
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
          this.updateOrderStatus('CANCELLED', '用户取消')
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
          // 模拟申请退款流程
          wx.showLoading({
            title: '申请中...'
          })
          
          setTimeout(() => {
            wx.hideLoading()
            
            // 模拟店长自动同意退款（实际场景中需要店长操作）
            wx.showModal({
              title: '退款申请',
              content: '退款申请已提交，店长同意后将自动退款',
              showCancel: false,
              confirmText: '确定',
              success: () => {
                // 模拟店长同意退款
                setTimeout(() => {
                  this.processRefund()
                }, 2000)
              }
            })
          }, 1000)
        }
      }
    })
  },

  // 处理退款
  processRefund() {
    const orders = app.globalData.orders
    const orderIndex = orders.findIndex(o => o.id === this.data.orderId)
    
    if (orderIndex !== -1) {
      orders[orderIndex].status = 'REFUNDED'
      orders[orderIndex].statusText = '已退款'
      orders[orderIndex].refundTime = new Date().toISOString()
      orders[orderIndex].refundReason = '用户申请退款'
      
      this.setData({
        'order.status': 'REFUNDED',
        'order.statusText': '已退款',
        'order.refundTime': new Date().toISOString()
      })

      wx.showToast({
        title: '退款成功',
        icon: 'success'
      })
    }
  },

  // 到店核销（店长操作）
  checkInOrder() {
    // 检查是否是管理员（实际场景中应该检查用户权限）
    const isAdmin = app.isAdmin()
    
    if (!isAdmin) {
      wx.showToast({
        title: '只有店长可以核销',
        icon: 'error'
      })
      return
    }

    wx.showModal({
      title: '确认核销',
      content: '确认用户已到店，完成核销？',
      success: (res) => {
        if (res.confirm) {
          this.updateOrderStatus('COMPLETED', '到店核销完成')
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

  updateOrderStatus(newStatus, reason = '') {
    const orders = app.globalData.orders
    const orderIndex = orders.findIndex(o => o.id === this.data.orderId)
    
    if (orderIndex !== -1) {
      const order = orders[orderIndex]
      order.status = newStatus
      order.statusText = this.getStatusText(newStatus)
      
      // 记录状态变更时间和原因
      if (newStatus === 'CANCELLED') {
        order.cancelTime = new Date().toISOString()
        order.cancelReason = reason
      } else if (newStatus === 'COMPLETED') {
        order.completeTime = new Date().toISOString()
        order.completeReason = reason
      }
      
      this.setData({
        'order.status': newStatus,
        'order.statusText': this.getStatusText(newStatus)
      })

      const statusMessages = {
        'CANCELLED': '订单已取消',
        'COMPLETED': '订单已完成'
      }

      wx.showToast({
        title: statusMessages[newStatus] || '订单状态已更新',
        icon: 'success'
      })
    }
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