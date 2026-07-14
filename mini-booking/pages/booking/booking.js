// pages/booking/booking.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    roomId: null,
    storeId: null,
    room: {},
    store: {},
    rooms: [], // 店铺的所有房间
    
    // 预订信息
    bookingDate: '',
    selectedTimeSlots: [], // 多选时间段
    userCount: 1,
    duration: 0, // 通过时间段计算，不在手动选择
    
    // 表单数据
    contactName: '',
    contactPhone: '',
    remark: '',
    
    // 优惠券
    showCouponModal: false,
    coupons: [],
    selectedCoupon: null,
    selectedCouponId: null,
    discountAmount: 0,
    
    // 价格
    basePrice: 0,
    totalPrice: 0,
    
    // 时间段
    timeSlots: [],
    
    // 日期限制
    minDate: '',
    
    // 状态
    canBook: false,
    needSelectRoom: false // 是否需要选择房间
  },

  onLoad(options) {
    console.log('Booking页面接收到的参数:', options)
    
    // 检查是否有storeId
    if (!options.storeId) {
      console.error('缺少storeId参数:', options)
      wx.showToast({
        title: '参数错误',
        icon: 'error'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    
    const storeId = parseInt(options.storeId)
    const roomId = options.roomId ? parseInt(options.roomId) : null
    
    if (isNaN(storeId) || (roomId && isNaN(roomId))) {
      console.error('参数转换失败:', options)
      wx.showToast({
        title: '参数格式错误',
        icon: 'error'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    
    this.setData({
      storeId: storeId,
      roomId: roomId,
      needSelectRoom: !roomId // 如果没有roomId，则需要选择房间
    })
    
    this.loadStoreInfo(storeId)
    
    if (roomId) {
      // 有roomId，直接加载房间信息
      this.loadRoomInfo(roomId)
    } else {
      // 没有roomId，加载店铺的所有房间供选择
      this.loadStoreRooms(storeId)
    }
    
    this.initBookingForm()
    this.loadCoupons()
  },

  loadRoomInfo(roomId) {
    api.rooms.list().then(rooms => {
      const roomList = Array.isArray(rooms) ? rooms : []
      let room = roomList.find(r => r.id === roomId)

      if (!room) {
        room = roomList.find(r => r.id.toString() === roomId.toString())
      }

      if (!room) {
        console.error('房间不存在！roomId:', roomId)
        wx.showToast({ title: '房间不存在', icon: 'error' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      this.setData({ room })
      this.generateTimeSlots()
      this.calculatePrice()
    }).catch(err => {
      console.error('加载房间信息失败:', err)
      wx.showToast({ title: '加载房间失败', icon: 'error' })
    })
  },

  loadStoreInfo(storeId) {
    api.stores.list(config.defaultTenantCode).then(stores => {
      const storeList = Array.isArray(stores) ? stores : []
      const store = storeList.find(s => s.id === storeId) || {}
      this.setData({ store })
    }).catch(err => {
      console.error('加载店铺信息失败:', err)
    })
  },

  // 加载店铺的所有房间
  loadStoreRooms(storeId) {
    api.rooms.list(storeId).then(rooms => {
      const roomList = Array.isArray(rooms) ? rooms : []
      const roomImages = wx.getStorageSync('room_images') || {}
      const roomsWithImages = roomList.map(room => ({
        ...room,
        image: roomImages[room.id] || null
      }))
      this.setData({ rooms: roomsWithImages })
    }).catch(err => {
      console.error('加载店铺房间失败:', err)
    })
  },

  initBookingForm() {
    const currentUser = app.globalData.currentUser
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    const minDate = `${year}-${month}-${day}`
    
    this.setData({
      minDate: minDate,
      bookingDate: minDate, // 默认选择当天
      contactName: currentUser ? currentUser.name : '',
      contactPhone: currentUser ? currentUser.phone : ''
    })
  },

  generateTimeSlots() {
    const slots = []
    // 使用 openTime 和 closeTime 字段
    const openTime = this.data.store.openTime || '10:00:00'
    const closeTime = this.data.store.closeTime || '23:00:00'
    const [startTime] = openTime.split(':')
    const [endTime] = closeTime.split(':')
    const startHour = parseInt(startTime)
    const endHour = parseInt(endTime)
    
    // 获取当前时间，用于判断时间段是否已过
    const now = new Date()
    const currentHour = now.getHours()
    const isToday = this.data.bookingDate === this.data.minDate
    
    let hour = startHour
    let slotIndex = 0
    
    while (hour < endHour) {
      const nextHour = hour + 1
      const slotId = `slot-${slotIndex++}`
      
      // 如果是当天，已过的时间段禁用
      let disabled = false
      let statusText = '可预订'
      
      if (isToday && hour <= currentHour) {
        disabled = true
        statusText = '已过时间'
      } else {
        // 模拟随机预订状态
        const isBooked = Math.random() < 0.2
        disabled = isBooked
        statusText = isBooked ? '已预订' : '可预订'
      }
      
      slots.push({
        id: slotId,
        startTime: `${String(hour).padStart(2, '0')}:00`,
        endTime: `${String(nextHour).padStart(2, '0')}:00`,
        price: this.data.room.hourlyPrice || 0,
        disabled: disabled,
        statusText: statusText,
        selected: false
      })
      
      hour = nextHour
    }
    
    this.setData({
      timeSlots: slots
    })
  },

  loadCoupons() {
    // 模拟优惠券数据
    const coupons = [
      {
        id: 'coupon1',
        name: '新用户专享',
        description: '首次预订优惠10元',
        amount: 10,
        condition: '满50元可用'
      },
      {
        id: 'coupon2',
        name: '周末特惠',
        description: '周末预订优惠20元',
        amount: 20,
        condition: '满100元可用'
      },
      {
        id: 'coupon3',
        name: '团购优惠',
        description: '预订3小时以上优惠30元',
        amount: 30,
        condition: '满150元可用'
      }
    ]
    
    this.setData({
      coupons: coupons
    })
  },

  onDateChange(e) {
    this.setData({
      bookingDate: e.detail.value,
      selectedTimeSlots: [] // 清空已选择的时间段
    })
    // 重新生成时间段状态
    this.generateTimeSlots()
    this.checkCanBook()
  },

  selectTimeSlot(e) {
    const index = e.currentTarget.dataset.index
    const slots = this.data.timeSlots
    const slot = slots[index]
    
    if (slot.disabled) return
    
    // 切换选择状态
    slot.selected = !slot.selected
    
    // 获取所有选中的时间段
    const selectedSlots = slots.filter(s => s.selected)
    const duration = selectedSlots.length
    
    this.setData({
      timeSlots: slots,
      selectedTimeSlots: selectedSlots,
      duration: duration
    })
    
    this.calculatePrice(duration)
    this.checkCanBook()
    this.checkCanBook()
  },

  // 计算预订时长
  calculateDuration() {
    const selectedSlots = this.data.selectedTimeSlots
    if (selectedSlots.length === 0) {
      this.setData({
        duration: 0
      })
      return
    }
    
    // 按时间顺序排序
    selectedSlots.sort((a, b) => {
      const timeA = a.startTime.replace(':', '')
      const timeB = b.startTime.replace(':', '')
      return timeA - timeB
    })
    
    // 计算连续时间段的总时长
    let duration = selectedSlots.length
    this.setData({
      duration: duration
    })
  },

  decreaseCount() {
    const count = Math.max(1, this.data.userCount - 1)
    this.setData({
      userCount: count
    })
    this.checkCanBook()
  },

  increaseCount() {
    const count = Math.min(this.data.room.capacity, this.data.userCount + 1)
    this.setData({
      userCount: count
    })
    this.checkCanBook()
  },

  onCountInput(e) {
    let count = parseInt(e.detail.value) || 1
    count = Math.max(1, Math.min(this.data.room.capacity, count))
    
    this.setData({
      userCount: count
    })
    this.checkCanBook()
  },



  calculatePrice(duration) {
    const dur = duration !== undefined ? duration : this.data.duration
    const hourlyPrice = this.data.room.hourlyPrice || 0
    const basePrice = hourlyPrice * dur
    const totalPrice = (basePrice - (this.data.discountAmount || 0)).toFixed(2)
    
    this.setData({
      basePrice: basePrice,
      duration: dur,
      totalPrice: totalPrice
    })
  },

  onContactInput(e) {
    this.setData({
      contactName: e.detail.value
    })
    this.checkCanBook()
  },

  onPhoneInput(e) {
    this.setData({
      contactPhone: e.detail.value
    })
    this.checkCanBook()
  },

  onRemarkInput(e) {
    this.setData({
      remark: e.detail.value
    })
  },

  showCouponList() {
    this.setData({
      showCouponModal: true
    })
  },

  closeCouponModal() {
    this.setData({
      showCouponModal: false
    })
  },

  selectCoupon(e) {
    const couponId = e.currentTarget.dataset.id
    let selectedCoupon = null
    
    if (couponId) {
      selectedCoupon = this.data.coupons.find(c => c.id === couponId)
    }
    
    this.setData({
      selectedCoupon: selectedCoupon,
      selectedCouponId: couponId,
      showCouponModal: false,
      discountAmount: selectedCoupon ? selectedCoupon.amount : 0
    })
    
    this.calculatePrice()
  },

  checkCanBook() {
    // 如果还需要选择房间，不能预订
    if (this.data.needSelectRoom) {
      this.setData({
        canBook: false
      })
      return
    }
    
    const canBook = !!(
      this.data.roomId &&
      this.data.bookingDate &&
      this.data.selectedTimeSlots.length > 0 &&
      this.data.contactName &&
      this.data.contactPhone &&
      this.data.userCount > 0
    )
    
    this.setData({
      canBook: canBook
    })
  },

  // 选择房间
  selectRoom(e) {
    const room = e.detail && e.detail.room
    
    console.log('选择的房间:', room)
    
    this.setData({
      roomId: room.id,
      room: room,
      needSelectRoom: false,
      selectedTimeSlot: null, // 重置时间段选择
      timeSlots: [] // 重置时间段列表
    })
    
    // 重新生成时间段
    this.generateTimeSlots()
    this.calculatePrice()
    this.checkCanBook()
  },

  confirmBooking() {
    if (!this.data.canBook) {
      wx.showToast({
        title: '请完善预订信息',
        icon: 'error'
      })
      return
    }
    
    // 按时间顺序排序选中的时间段
    const selectedSlots = [...this.data.selectedTimeSlots].sort((a, b) => {
      const timeA = a.startTime.replace(':', '')
      const timeB = b.startTime.replace(':', '')
      return timeA - timeB
    })
    
    const firstSlot = selectedSlots[0]
    const lastSlot = selectedSlots[selectedSlots.length - 1]
    
    // 创建订单（使用安全范围的ID）
    const orderId = app.globalData.nextOrderId++
    const order = {
      id: orderId,
      orderNumber: 'ORDER' + orderId,
      userId: app.globalData.currentUser.id,
      storeId: this.data.storeId,
      storeName: this.data.store.name,
      storePhone: this.data.store.phone, // 添加店铺电话
      roomId: this.data.roomId,
      roomName: this.data.room.name,
      roomImage: this.data.room.image, // 添加房间图片
      gameType: this.data.room.gameType,
      capacity: this.data.room.capacity,
      bookingDate: this.data.bookingDate,
      startTime: firstSlot.startTime,
      endTime: lastSlot.endTime,
      duration: this.data.duration,
      userCount: this.data.userCount,
      contactName: this.data.contactName,
      contactPhone: this.data.contactPhone,
      remark: this.data.remark,
      basePrice: this.data.basePrice,
      discountAmount: this.data.discountAmount,
      totalPrice: this.data.totalPrice,
      selectedTimeSlots: selectedSlots, // 保存所有选中的时间段
      status: 'PENDING_PAYMENT',
      statusText: '待付款',
      createTime: new Date().toISOString()
    }
    
    // 保存订单（确保orders数组已初始化）
    if (!app.globalData.orders) {
      app.globalData.orders = []
    }
    app.globalData.orders.push(order)

    // 传递订单数据到确认页，避免确认页重新查后端
    app.globalData.pendingOrder = {
      order: order,
      room: this.data.room,
      store: this.data.store
    }

    // 跳转到预订确认页面
    wx.navigateTo({
      url: `/pages/booking/booking-confirm?orderId=${order.id}`
    })
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})