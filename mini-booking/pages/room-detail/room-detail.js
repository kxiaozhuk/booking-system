// pages/room-detail/room-detail.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')
const { handleError } = require('../../utils/error-handler')

Page({
  data: {
    roomId: null,
    room: {},
    store: {},
    availableTimeSlots: [],
    timeSlotGroups: [],
    selectedDate: '',
    minDate: '',
    isToday: true,
    selectedSlotId: null,
    equipmentList: [],
    loading: false
  },

  onLoad(options) {
    const roomId = parseInt(options.id || options.roomId)
    this.setData({ roomId: roomId })
    this.initDatePicker()
    this.loadRoomDetail(roomId)
  },

  loadRoomDetail(roomId) {
    this.setData({ loading: true })
    wx.showLoading({ title: '加载中...' })

    Promise.all([
      api.rooms.list(),
      api.stores.list(config.defaultTenantCode)
    ]).then(([allRooms, stores]) => {
      wx.hideLoading()
      const roomList = Array.isArray(allRooms) ? allRooms : []
      const room = roomList.find(r => r.id === roomId)

      if (!room) {
        wx.showToast({ title: '房间不存在', icon: 'error' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      const storeList = Array.isArray(stores) ? stores : []
      const store = storeList.find(s => s.id === room.storeId) || {}
      const equipmentList = room.equipment ? room.equipment.split(/[,，、\n]/).filter(item => item.trim()) : []

      this.setData({ room, store, equipmentList, loading: false })
      this.generateTimeSlots()
    }).catch(err => {
      wx.hideLoading()
      handleError(err, '加载房间详情')
      this.setData({ loading: false })
    })
  },

  initDatePicker() {
    const today = new Date()
    const minDate = today.toISOString().split('T')[0]
    this.setData({
      minDate: minDate,
      selectedDate: minDate,
      isToday: true
    })
  },

  generateTimeSlots() {
    const store = this.data.store
    const room = this.data.room
    const openTime = store.openTime || room.availableStart || '10:00:00'
    const closeTime = store.closeTime || room.availableEnd || '23:00:00'
    const startHour = parseInt(openTime.split(':')[0])
    const endHour = parseInt(closeTime.split(':')[0])
    const isToday = this.data.isToday
    const now = new Date()
    const currentHour = now.getHours()

    const slots = []
    let slotIndex = 0
    for (let hour = startHour; hour < endHour; hour++) {
      const isPast = isToday && hour <= currentHour
      const roomAvailable = room.status === 1 || room.status === '1'
      slots.push({
        id: `slot-${slotIndex++}`,
        startTime: `${String(hour).padStart(2, '0')}:00`,
        endTime: `${String(hour + 1).padStart(2, '0')}:00`,
        hour: hour,
        price: room.hourlyPrice || 0,
        available: roomAvailable && !isPast,
        isPast: isPast,
        isBooked: false,
        selected: false
      })
    }

    // 通过 API 检查已预订的时间段
    api.orders.bookSlots(this.data.roomId, this.data.selectedDate).then(bookedSlots => {
      if (Array.isArray(bookedSlots)) {
        const bookedHours = new Set()
        bookedSlots.forEach(bs => {
          const h = bs.hour || (bs.startTime ? parseInt(bs.startTime.split(':')[0]) : null)
          if (h !== null) bookedHours.add(h)
        })
        slots.forEach(s => {
          if (bookedHours.has(s.hour)) {
            s.available = false
            s.isBooked = true
          }
        })
      }
      const timeSlotGroups = this.groupSlotsByPeriod(slots)
      this.setData({ availableTimeSlots: slots, timeSlotGroups })
    }).catch(() => {
      // API 失败时保持原状态
      const timeSlotGroups = this.groupSlotsByPeriod(slots)
      this.setData({ availableTimeSlots: slots, timeSlotGroups })
    })
  },

  // 时段分组（复用 booking 页面的逻辑）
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

  onDateChange(e) {
    const selectedDate = e.detail.value
    const today = new Date().toISOString().split('T')[0]
    this.setData({
      selectedDate: selectedDate,
      isToday: selectedDate === today,
      selectedSlotId: null
    })
    this.generateTimeSlots()
  },

  selectTimeSlot(e) {
    const slotId = e.currentTarget.dataset.id
    const slot = this.data.availableTimeSlots.find(s => s.id === slotId)

    if (!slot || !slot.available) {
      wx.showToast({ title: '该时段不可预订', icon: 'none' })
      return
    }

    const newSelectedId = this.data.selectedSlotId === slotId ? null : slotId
    const slots = this.data.availableTimeSlots.map(s => ({
      ...s,
      selected: s.id === newSelectedId
    }))
    const timeSlotGroups = this.groupSlotsByPeriod(slots)

    this.setData({
      availableTimeSlots: slots,
      timeSlotGroups: timeSlotGroups,
      selectedSlotId: newSelectedId
    })

    if (newSelectedId) {
      wx.showToast({ title: '已选择时段，请点击立即预订', icon: 'none' })
    }
  },

  navigateToBooking() {
    if (!app.globalData.currentUser) {
      wx.showModal({
        title: '请先登录',
        content: '预订需要先登录账号',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' })
          }
        }
      })
      return
    }
    wx.navigateTo({
      url: `/pages/booking/booking?roomId=${this.data.roomId}&storeId=${this.data.room.storeId}`
    })
  },

  navigateToStore() {
    wx.navigateTo({
      url: `/pages/store-detail/store-detail?id=${this.data.store.id}`
    })
  },

  getStatusText(status) {
    const statusTexts = {1:'空闲',2:'已预订',3:'使用中',4:'不可订','available':'可预订','occupied':'使用中','maintenance':'维护中','unavailable':'不可订'}
    return statusTexts[status] || '未知'
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadRoomDetail(this.data.roomId)
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: `${this.data.room.name} - ${this.data.store.name}`,
      path: `/pages/room-detail/room-detail?id=${this.data.roomId}`
    }
  }
})
