// pages/room-detail/room-detail.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    roomId: null,
    room: {},
    store: {},
    availableTimeSlots: [],
    selectedDate: '',
    minDate: '',
    todayBookings: [],
    isToday: true,
    selectedSlotId: null,
    equipmentList: []
  },

  onLoad(options) {
    const roomId = parseInt(options.id || options.roomId)
    this.setData({ roomId: roomId })
    this.loadRoomDetail(roomId)
    this.initDatePicker()
  },

  loadRoomDetail(roomId) {
    wx.showLoading({ title: '加载中...' })

    // 并行加载房间和店铺数据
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

      this.setData({ room, store, equipmentList })
      this.generateTimeSlots()
    }).catch(err => {
      wx.hideLoading()
      console.error('加载房间失败:', err)
      wx.showToast({ title: '加载失败，请重试', icon: 'none' })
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
    const slots = []
    const store = this.data.store
    const room = this.data.room
    const openTime = store.openTime || room.availableStart || '10:00:00'
    const closeTime = store.closeTime || room.availableEnd || '23:00:00'
    const startHour = parseInt(openTime.split(':')[0])
    const endHour = parseInt(closeTime.split(':')[0])

    let slotIndex = 0
    for (let hour = startHour; hour < endHour; hour++) {
      slots.push({
        id: `slot-${slotIndex++}`,
        startTime: `${hour.toString().padStart(2, '0')}:00`,
        endTime: `${(hour + 1).toString().padStart(2, '0')}:00`,
        price: room.hourlyPrice || 0,
        available: room.status === 1 || room.status === '1'
      })
    }

    this.setData({ availableTimeSlots: slots })
  },

  onDateChange(e) {
    const selectedDate = e.detail.value
    const today = new Date().toISOString().split('T')[0]
    this.setData({
      selectedDate: selectedDate,
      isToday: selectedDate === today
    })
  },

  selectTimeSlot(e) {
    const slotId = e.currentTarget.dataset.id
    const slot = this.data.availableTimeSlots.find(s => s.id === slotId)

    if (!slot || !slot.available) {
      wx.showToast({ title: '该时段不可预订', icon: 'error' })
      return
    }

    const newSelectedId = this.data.selectedSlotId === slotId ? null : slotId
    const slots = this.data.availableTimeSlots.map(s => ({
      ...s,
      selected: s.id === newSelectedId
    }))

    this.setData({
      availableTimeSlots: slots,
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
