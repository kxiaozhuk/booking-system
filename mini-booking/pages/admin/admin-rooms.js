// pages/admin/admin-rooms.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    rooms: [],
    storeOptions: [],
    storeIndex: 0,
    loading: true,
    showEditModal: false,
    isEditing: false,
    formData: {},
    statusIndex: 0,
    statusOptions: ['空闲', '已预订', '使用中', '不可订']
  },

  onLoad() {
    this.checkAuth()
    this.initStoreOptions()
  },

  onShow() {
    if (app.isAdmin()) {
      this.loadRooms()
    }
  },

  checkAuth() {
    if (!app.isAdmin()) {
      wx.showModal({
        title: '权限不足',
        content: '您没有权限访问房间管理',
        showCancel: false,
        success: () => wx.switchTab({ url: '/pages/index/index' })
      })
    }
  },

  initStoreOptions() {
    const currentUser = app.globalData.currentUser
    api.stores.list(config.defaultTenantCode).then(stores => {
      let storeList = Array.isArray(stores) ? stores : []

      // 店长只显示自己的店铺
      if (currentUser && currentUser.role === 'STORE_MANAGER' && currentUser.storeId) {
        storeList = storeList.filter(s => s.id === currentUser.storeId)
      }

      this.setData({ storeOptions: storeList })
      if (storeList.length > 0) {
        this.loadRooms()
      }
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  loadRooms() {
    const storeId = this.data.storeOptions[this.data.storeIndex]?.id
    if (!storeId) {
      this.setData({ loading: false })
      return
    }

    this.setData({ loading: true })

    api.rooms.list(storeId).then(rooms => {
      const roomList = Array.isArray(rooms) ? rooms.map(room => {
        const equipmentList = room.equipment ? room.equipment.split(/[,，、\n]/).filter(item => item.trim()) : []
        return { ...room, equipmentList, todayBookings: 0, monthlyRevenue: '0.00' }
      }) : []

      this.setData({ rooms: roomList, loading: false })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  onStoreChange(e) {
    this.setData({ storeIndex: parseInt(e.detail.value) })
    this.loadRooms()
  },

  addRoom() {
    const storeId = this.data.storeOptions[this.data.storeIndex]?.id
    if (!storeId) {
      wx.showToast({ title: '请先选择店铺', icon: 'error' })
      return
    }

    this.setData({
      showEditModal: true,
      isEditing: false,
      formData: {
        storeId: storeId,
        name: '', gameType: '', capacity: 4,
        hourlyPrice: 50, equipment: '', description: '',
        status: 1, availableStart: '00:00:00', availableEnd: '23:59:59'
      },
      statusIndex: 0
    })
  },

  editRoom(e) {
    const roomId = e.currentTarget.dataset.id
    const room = this.data.rooms.find(r => r.id === roomId)

    if (room) {
      const statusMap = [1, 2, 3, 4]
      const statusIndex = statusMap.indexOf(room.status)

      this.setData({
        showEditModal: true,
        isEditing: true,
        formData: { ...room },
        statusIndex: statusIndex >= 0 ? statusIndex : 0
      })
    }
  },

  deleteRoom(e) {
    const roomId = e.currentTarget.dataset.id

    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个房间吗？',
      success: (res) => {
        if (res.confirm) {
          api.rooms.delete(roomId).then(() => {
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadRooms()
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'error' })
          })
        }
      }
    })
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({ [`formData.${field}`]: value })
  },

  onStatusChange(e) {
    const statusIndex = parseInt(e.detail.value)
    const statusMap = [1, 2, 3, 4]
    this.setData({
      statusIndex: statusIndex,
      'formData.status': statusMap[statusIndex]
    })
  },

  saveRoom() {
    const formData = this.data.formData

    if (!formData.name || !formData.gameType || !formData.capacity || !formData.hourlyPrice) {
      wx.showToast({ title: '请填写完整信息', icon: 'error' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    const saveData = {
      ...formData,
      capacity: parseInt(formData.capacity),
      hourlyPrice: parseFloat(formData.hourlyPrice),
      tenantCode: config.defaultTenantCode
    }

    if (this.data.isEditing) {
      api.rooms.update(formData.id, saveData).then(() => {
        wx.hideLoading()
        this.closeModal()
        this.loadRooms()
        wx.showToast({ title: '保存成功', icon: 'success' })
      }).catch(() => {
        wx.hideLoading()
        wx.showToast({ title: '保存失败', icon: 'error' })
      })
    } else {
      api.rooms.create(saveData).then(() => {
        wx.hideLoading()
        this.closeModal()
        this.loadRooms()
        wx.showToast({ title: '添加成功', icon: 'success' })
      }).catch(() => {
        wx.hideLoading()
        wx.showToast({ title: '添加失败', icon: 'error' })
      })
    }
  },

  closeModal() {
    this.setData({
      showEditModal: false,
      formData: {}
    })
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ 'formData.image': res.tempFilePaths[0] })
        wx.showToast({ title: '图片已选择', icon: 'success' })
      }
    })
  },

  removeImage() {
    this.setData({ 'formData.image': null })
  },

  getStatusText(status) {
    const map = {1:'空闲',2:'已预订',3:'使用中',4:'不可订','available':'可预订','occupied':'使用中','maintenance':'维护中','unavailable':'不可订'}
    return map[status] || '未知'
  },

  previewRoomImage(e) {
    const src = e.currentTarget.dataset.src
    if (src) {
      wx.previewImage({ current: src, urls: [src] })
    }
  },

  previewFormImage() {
    const img = this.data.formData.image
    if (img) {
      wx.previewImage({ current: img, urls: [img] })
    }
  },

  showImageInfo() {
    const img = this.data.formData.image
    wx.showModal({
      title: '图片信息',
      content: img || '暂无图片',
      showCancel: false
    })
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadRooms()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: '房间管理 - 主机游戏预订平台',
      path: '/pages/admin/admin-rooms'
    }
  }
})
