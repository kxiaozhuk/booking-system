// pages/booking/booking.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')
const orderStorage = require('../../utils/order-storage')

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
      this.setData({ rooms: roomList })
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
    const openTime = this.data.store.openTime || '10:00:00'
    const closeTime = this.data.store.closeTime || '23:00:00'
    const startHour = parseInt(openTime.split(':')[0])
    const endHour = parseInt(closeTime.split(':')[0])
    const isToday = this.data.bookingDate === this.data.minDate
    const now = new Date()
    const currentHour = now.getHours()

    // 构造基础时间段
    const baseSlots = []
    let slotIndex = 0
    for (let hour = startHour; hour < endHour; hour++) {
      const nextHour = hour + 1
      baseSlots.push({
        id: `slot-${slotIndex}`,
        globalIndex: slotIndex,
        startTime: `${String(hour).padStart(2, '0')}:00`,
        endTime: `${String(nextHour).padStart(2, '0')}:00`,
        hour: hour,
        price: this.data.room.hourlyPrice || 0,
        selected: false
      })
      slotIndex++
    }

    // 优先从 API 获取已预订时间段
    if (this.data.roomId && this.data.storeId) {
      api.orders.bookSlots(this.data.roomId, this.data.bookingDate).then(bookedSlots => {
        this.markTimeSlots(baseSlots, bookedSlots, isToday, currentHour)
      }).catch(() => {
        // API 失败时：从本地订单筛选已预订时间段
        const localBooked = this.getLocalBookedSlots()
        this.markTimeSlots(baseSlots, localBooked, isToday, currentHour)
      })
    } else {
      this.markTimeSlots(baseSlots, [], isToday, currentHour)
    }
  },

  // 标记时间段的可用/禁用状态
  markTimeSlots(slots, bookedSlots, isToday, currentHour) {
    const bookedHours = new Set()
    if (Array.isArray(bookedSlots)) {
      bookedSlots.forEach(bs => {
        const h = bs.hour || (bs.startTime ? parseInt(bs.startTime.split(':')[0]) : null)
        if (h !== null) bookedHours.add(h)
      })
    }

    slots.forEach(s => {
      if (isToday && s.hour <= currentHour) {
        s.disabled = true; s.statusText = '已过时间'; s.isPast = true; s.isBooked = false
      } else if (bookedHours.has(s.hour)) {
        s.disabled = true; s.statusText = '已预订'; s.isPast = false; s.isBooked = true
      } else {
        s.disabled = false; s.statusText = '可预订'; s.isPast = false; s.isBooked = false
      }
    })

    const presetDurations = [
      { hours: 1, label: '1小时' }, { hours: 2, label: '2小时' },
      { hours: 3, label: '3小时' }, { hours: 4, label: '4小时' }
    ]
    const timeSlotGroups = this.groupSlotsByPeriod(slots)

    this.setData({
      timeSlots: slots,
      timeSlotGroups: timeSlotGroups,
      presetDurations: presetDurations
    })
  },

  // 从本地订单获取已预订时间段（API 降级方案）
  getLocalBookedSlots() {
    const orders = app.globalData.orders || []
    return orders
      .filter(o => o.roomId === this.data.roomId && o.bookingDate === this.data.bookingDate)
      .filter(o => !['CANCELLED', 'REFUNDED'].includes(o.status))
      .map(o => ({ hour: parseInt((o.startTime || '').split(':')[0]) }))
  },

  // 按时段分组
  groupSlotsByPeriod(slots) {
    const groups = []
    
    const morning = slots.filter(s => s.hour >= 6 && s.hour < 12)
    const afternoon = slots.filter(s => s.hour >= 12 && s.hour < 18)
    const evening = slots.filter(s => s.hour >= 18 || s.hour < 6)
    
    if (morning.length > 0) groups.push({ label: '☀️ 上午', slots: morning })
    if (afternoon.length > 0) groups.push({ label: '🌤 下午', slots: afternoon })
    if (evening.length > 0) groups.push({ label: '🌙 晚上', slots: evening })
    
    return groups
  },

  // 快捷选择预设时长
  selectPresetDuration(e) {
    const hours = e.currentTarget.dataset.hours
    const slots = this.data.timeSlots
    
    // 先清除所有选择
    slots.forEach(s => { s.selected = false })
    
    // 找到第一个可用的连续 hours 个时间段
    let found = false
    for (let i = 0; i <= slots.length - hours; i++) {
      const segment = slots.slice(i, i + hours)
      const allAvailable = segment.every(s => !s.disabled)
      if (allAvailable) {
        segment.forEach(s => { s.selected = true })
        found = true
        break
      }
    }
    
    if (!found) {
      wx.showToast({ title: '没有足够的连续可用时间段', icon: 'none' })
      this.setData({ timeSlotGroups: this.groupSlotsByPeriod(slots) })
      return
    }
    
    const selectedSlots = slots.filter(s => s.selected)
    const duration = selectedSlots.length
    const timeSlotGroups = this.groupSlotsByPeriod(slots)
    
    this.setData({
      timeSlots: slots,
      timeSlotGroups: timeSlotGroups,
      selectedTimeSlots: selectedSlots,
      duration: duration
    })
    
    this.calculatePrice(duration)
    this.checkCanBook()
  },

  loadCoupons() {
    // 优先从 API 加载优惠券
    api.coupons.list().then(coupons => {
      const list = Array.isArray(coupons) ? coupons : []
      if (list.length > 0) {
        // 映射后端字段到前端兼容格式
        this.setData({
          coupons: list.map(c => ({
            ...c,
            name: c.code || c.name,
            description: c.remark || c.description || '',
            amount: c.discountAmount !== undefined ? c.discountAmount : c.amount,
            condition: c.minAmount ? `满${c.minAmount}元可用` : (c.condition || '')
          }))
        })
        return
      }
      // API 返回空时使用默认数据
      this.setData({ coupons: this.getDefaultCoupons() })
    }).catch(() => {
      // API 不可用时使用默认优惠券
      this.setData({ coupons: this.getDefaultCoupons() })
    })
  },

  // 默认优惠券（API 不可用时的兜底数据）
  getDefaultCoupons() {
    return [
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
    const timeSlotGroups = this.groupSlotsByPeriod(slots)
    
    this.setData({
      timeSlots: slots,
      timeSlotGroups: timeSlotGroups,
      selectedTimeSlots: selectedSlots,
      duration: duration
    })
    
    this.calculatePrice(duration)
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
    
    // 构建订单数据（后端需要的字段格式）
    const orderData = {
      userId: app.globalData.currentUser ? app.globalData.currentUser.id : null,
      storeId: this.data.storeId,
      roomId: this.data.roomId,
      startTime: `${this.data.bookingDate}T${firstSlot.startTime}:00`,
      endTime: `${this.data.bookingDate}T${lastSlot.endTime}:00`,
      hours: this.data.duration,
      pricePerHour: this.data.room.hourlyPrice || 0,
      discountAmount: this.data.discountAmount,
      totalAmount: parseFloat(this.data.totalPrice),
      remark: this.data.remark
    }

    wx.showLoading({ title: '提交中...', mask: true })

    // 优先通过 API 创建订单
    api.orders.create(orderData).then(remoteOrder => {
      wx.hideLoading()
      
      // 远端返回的订单
      const order = {
        ...remoteOrder,
        storeName: this.data.store.name,
        storePhone: this.data.store.phone,
        roomName: this.data.room.name,
        roomImage: this.data.room.image,
        gameType: this.data.room.gameType,
        capacity: this.data.room.capacity,
        statusText: '待付款'
      }

      // 同步到全局内存
      if (!app.globalData.orders) app.globalData.orders = []
      app.globalData.orders.push(order)
      app.syncOrders()

      // 传递订单到确认页
      app.globalData.pendingOrder = {
        order: order,
        room: this.data.room,
        store: this.data.store
      }

      wx.navigateTo({
        url: `/pages/booking/booking-confirm?orderId=${order.id}`
      })
    }).catch(err => {
      wx.hideLoading()
      console.error('[Booking] API 创建订单失败，使用本地存储:', err)
      
      // API 不可用时，本地创建订单
      const localId = Date.now()
      const order = {
        id: localId,
        orderNumber: 'LOCAL' + localId,
        userId: app.globalData.currentUser ? app.globalData.currentUser.id : null,
        storeId: this.data.storeId,
        storeName: this.data.store.name,
        storePhone: this.data.store.phone,
        roomId: this.data.roomId,
        roomName: this.data.room.name,
        roomImage: this.data.room.image,
        gameType: this.data.room.gameType,
        capacity: this.data.room.capacity,
        bookingDate: this.data.bookingDate,
        startTime: firstSlot.startTime + ':00',
        endTime: lastSlot.endTime + ':00',
        duration: this.data.duration,
        userCount: this.data.userCount,
        contactName: this.data.contactName,
        contactPhone: this.data.contactPhone,
        remark: this.data.remark,
        basePrice: this.data.basePrice,
        discountAmount: this.data.discountAmount,
        totalPrice: parseFloat(this.data.totalPrice),
        selectedTimeSlots: selectedSlots.map(s => ({
          startTime: s.startTime,
          endTime: s.endTime
        })),
        status: 'PENDING_PAYMENT',
        statusText: '待付款',
        createTime: new Date().toISOString(),
        _localOnly: true // 标记为纯本地订单
      }

      // 保存到全局内存和本地持久化
      if (!app.globalData.orders) app.globalData.orders = []
      app.globalData.orders.push(order)
      app.syncOrders()
      orderStorage.markSyncPending()

      wx.showToast({
        title: '网络不稳定，订单已本地保存',
        icon: 'none',
        duration: 2000
      })

      // 传递订单到确认页
      app.globalData.pendingOrder = {
        order: order,
        room: this.data.room,
        store: this.data.store
      }

      setTimeout(() => {
        wx.navigateTo({
          url: `/pages/booking/booking-confirm?orderId=${order.id}`
        })
      }, 2000)
    })
  },

  stopPropagation() {
    // 阻止事件冒泡
  }
})