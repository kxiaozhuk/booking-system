// pages/store-detail/store-detail.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')
const { safeApiCall } = require('../../utils/error-handler')

Page({
  data: {
    storeId: null,
    store: {},
    rooms: [],
    loading: true,
    currentUser: null,
    isAdmin: false,
    gallery: [],
    isFavorited: false,
    descriptionTexts: [],
    currentDescriptionIndex: 0,
    descExpanded: false,
    descPreviewCount: 3
  },

  onLoad(options) {
    const storeId = parseInt(options.id)
    this.setData({
      storeId: storeId,
      currentUser: app.globalData.currentUser,
      isAdmin: app.isAdmin(),
      isFavorited: this.checkFavorite(storeId)
    })
    this.loadStoreDetail(storeId)
  },

  onShow() {
    this.setData({
      currentUser: app.globalData.currentUser,
      isAdmin: app.isAdmin()
    })
    this.startDescAutoPlay()
  },

  onHide() {
    this.stopDescAutoPlay()
  },

  onUnload() {
    this.stopDescAutoPlay()
  },

  checkFavorite(storeId) {
    const favorites = wx.getStorageSync('favorites') || []
    return favorites.includes(storeId)
  },

  loadStoreDetail(storeId) {
    this.setData({ loading: true })

    Promise.all([
      api.stores.list(config.defaultTenantCode).then(stores => {
        const storeList = Array.isArray(stores) ? stores : []
        return storeList.find(s => s.id === storeId) || null
      }),
      api.rooms.list(storeId),
      api.stores.getAlbum(storeId).catch(() => null)
    ]).then(([store, rooms, albumData]) => {
      if (!store) {
        wx.showToast({ title: '店铺不存在', icon: 'error' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      store.status = store.status === 0 ? 'active' : 'inactive'

      // 处理描述文本
      const desc = store.description || ''
      const descriptionTexts = desc ? desc.split(/[。！？\n]/).filter(s => s.trim()) : (desc ? [desc] : [])

      // 处理相册
      let gallery = []
      if (albumData) {
        // API 返回的可能是字符串（JSON 或逗号分隔），也可能是数组
        try {
          if (typeof albumData === 'string') {
            if (albumData.startsWith('[')) {
              gallery = JSON.parse(albumData)
            } else if (albumData.length > 0) {
              gallery = albumData.split(',').map(s => s.trim()).filter(Boolean)
            }
          } else if (Array.isArray(albumData)) {
            gallery = albumData
          }
        } catch (e) {
          console.error('解析相册数据失败:', e)
        }
      }

      const roomList = Array.isArray(rooms) ? rooms.map(room => ({
        ...room,
        status: {1:'available',2:'occupied',3:'maintenance',4:'unavailable'}[room.status] || 'unknown',
        equipmentList: room.equipment ? room.equipment.split(/[,，、\n]/).filter(item => item.trim()) : []
      })) : []

      this.setData({
        store: store,
        rooms: roomList,
        gallery: gallery,
        descriptionTexts: descriptionTexts,
        loading: false
      })

      // 描述超过3段时启动自动轮播
      if (descriptionTexts.length > 1) {
        this.startDescAutoPlay()
      }
    }).catch(err => {
      console.error('加载店铺详情失败:', err)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败，请重试', icon: 'none' })
    })
  },

  // 描述自动轮播
  startDescAutoPlay() {
    this.stopDescAutoPlay()
    const texts = this.data.descriptionTexts
    if (texts.length <= 1) return
    this._descTimer = setInterval(() => {
      const next = (this.data.currentDescriptionIndex + 1) % texts.length
      this.setData({ currentDescriptionIndex: next })
    }, 4000)
  },

  stopDescAutoPlay() {
    if (this._descTimer) {
      clearInterval(this._descTimer)
      this._descTimer = null
    }
  },

  // 切换描述展开/收起
  toggleDescExpand() {
    this.setData({ descExpanded: !this.data.descExpanded })
  },

  // WXML 绑定方法
  callStore() {
    const phone = this.data.store.phone
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone })
    }
  },

  showLocation() {
    const store = this.data.store
    wx.showModal({
      title: store.name || '店铺地址',
      content: store.address || '暂无地址信息',
      showCancel: false
    })
  },

  toggleFavorite() {
    const storeId = this.data.storeId
    let favorites = wx.getStorageSync('favorites') || []
    const isFavorited = !this.data.isFavorited

    if (isFavorited) {
      if (!favorites.includes(storeId)) favorites.push(storeId)
    } else {
      favorites = favorites.filter(id => id !== storeId)
    }

    wx.setStorageSync('favorites', favorites)
    this.setData({ isFavorited })
    wx.showToast({ title: isFavorited ? '已收藏' : '已取消收藏', icon: 'none' })
  },

  previewImage(e) {
    const index = e.currentTarget.dataset.index
    const gallery = this.data.gallery
    if (gallery.length > 0) {
      wx.previewImage({ current: gallery[index], urls: gallery })
    }
  },

  onTouchStart() {},
  onTouchEnd() {},

  switchDescription(e) {
    this.setData({ currentDescriptionIndex: parseInt(e.currentTarget.dataset.index) })
    // 手动点击后重置自动轮播计时
    this.startDescAutoPlay()
  },

  navigateToRoomDetail(e) {
    const roomId = e.detail ? e.detail.room.id : e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/room-detail/room-detail?id=${roomId}` })
  },

  navigateToRoom(e) {
    const roomId = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/room-detail/room-detail?id=${roomId}` })
  },

  navigateToBooking(e) {
    const roomId = e.currentTarget.dataset.id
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
    wx.navigateTo({ url: `/pages/booking/booking?roomId=${roomId}&storeId=${this.data.storeId}` })
  },

  quickBook() {
    if (!app.globalData.currentUser) {
      wx.showModal({
        title: '请先登录',
        content: '登录后才能预订',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' })
          }
        }
      })
      return
    }
    // 跳转预订页面
    const rooms = this.data.rooms
    if (rooms.length > 0) {
      wx.navigateTo({ url: `/pages/booking/booking?roomId=${rooms[0].id}&storeId=${this.data.storeId}` })
    } else {
      wx.showToast({ title: '暂无可用房间', icon: 'none' })
    }
  },

  editRoomImage(e) {
    const roomId = e.detail.roomId
    wx.showToast({ title: '编辑房间图片', icon: 'none' })
  },

  manageRoom(e) {
    const roomId = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/room-detail/room-detail?id=${roomId}` })
  },

  manageGallery() {
    wx.navigateTo({ url: `/pages/admin/store-gallery/store-gallery?id=${this.data.storeId}` })
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadStoreDetail(this.data.storeId)
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: this.data.store.name ? `${this.data.store.name} - 主机游戏预订` : '店铺详情',
      path: `/pages/store-detail/store-detail?id=${this.data.storeId}`
    }
  }
})
