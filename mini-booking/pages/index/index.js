// pages/index/index.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    currentUser: null,
    banners: [
      { id: 1, text: '🎮 专业电竞设备等你来战' },
      { id: 2, text: '🏆 优惠活动进行中' },
      { id: 3, text: '🎯 新店开业，首单立减' }
    ],
    stores: [],
    recommendedStores: [],
    popularRooms: [],
    loading: true
  },

  onLoad() {
    this.setData({ currentUser: app.globalData.currentUser })
    this.loadData()
  },

  onShow() {
    this.setData({ currentUser: app.globalData.currentUser })
  },

  loadData() {
    this.setData({ loading: true })

    api.stores.list(config.defaultTenantCode).then(stores => {
      const storeList = Array.isArray(stores) ? stores : []

      // 店铺作为推荐（先展示基本信息）
      const recommendedStores = storeList.map(store => ({
        ...store,
        status: store.status === 0 ? 'active' : 'inactive',
        minPrice: 0,
        roomCount: 0
      }))

      // 加载每个店铺的房间，用于热门房间 + 丰富推荐店铺价格
      if (storeList.length > 0) {
        const roomPromises = storeList.map(store =>
          api.rooms.list(store.id).then(rooms => {
            const roomList = Array.isArray(rooms) ? rooms : []
            // 更新推荐店铺的价格和房间数
            const storeRooms = roomList.filter(r => r.storeId === store.id)
            if (storeRooms.length > 0) {
              const storeData = recommendedStores.find(s => s.id === store.id)
              if (storeData) {
                storeData.roomCount = storeRooms.length
                storeData.minPrice = Math.min(...storeRooms.map(r => r.hourlyPrice || 999))
              }
            }
            // 返回房间列表用于热门房间
            return roomList.map(room => ({
              ...room,
              status: {1:'available',2:'occupied',3:'maintenance',4:'unavailable'}[room.status] || 'unknown',
              storeName: store.name
            }))
          }).catch(() => [])
        )

        Promise.all(roomPromises).then(allRooms => {
          const popularRooms = [].concat(...allRooms).slice(0, 6)
          this.setData({ stores: storeList, recommendedStores, popularRooms, loading: false })
        })
      } else {
        this.setData({ stores: storeList, recommendedStores, loading: false })
      }
    }).catch(err => {
      console.error('加载数据失败:', err)
      this.setData({ loading: false })
    })
  },

  // WXML 绑定方法
  navigateToStores() {
    wx.switchTab({ url: '/pages/searches/services' })
  },

  navigateToOrders() {
    if (!app.globalData.currentUser) {
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }
    wx.switchTab({ url: '/pages/orders/orders' })
  },

  navigateToProfile() {
    wx.switchTab({ url: '/pages/profile/profile' })
  },

  scanCode() {
    wx.showToast({ title: '扫码功能开发中', icon: 'none' })
  },

  navigateToStoreDetail(e) {
    const storeId = e.detail ? e.detail.storeId : e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${storeId}` })
  },

  navigateToRoomDetail(e) {
    const room = e.detail ? e.detail.room : {}
    if (room.id) {
      wx.navigateTo({ url: `/pages/room-detail/room-detail?id=${room.id}` })
    }
  },

  quickBook(e) {
    const storeId = e.currentTarget.dataset.id
    if (!app.globalData.currentUser) {
      wx.showModal({
        title: '请先登录',
        content: '登录后才能预订房间',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({ url: '/pages/login/login' })
          }
        }
      })
      return
    }
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${storeId}` })
  },

  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: '主机游戏预订平台 - 专业电竞体验',
      path: '/pages/index/index'
    }
  }
})
