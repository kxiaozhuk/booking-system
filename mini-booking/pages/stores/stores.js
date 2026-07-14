// pages/stores/stores.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    currentUser: null,
    stores: [],
    searchKeyword: '',
    loading: true,
    sortTabs: [
      { name: '全部', value: 'all' },
      { name: '最近', value: 'nearest' },
      { name: '最低价', value: 'lowest' }
    ],
    sortBy: 'all',
    filteredStores: [],
    searchShow: false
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

      const enrichedStores = storeList.map(store => ({
        ...store,
        status: store.status === 0 ? 'active' : 'inactive',
        distance: Math.floor(Math.random() * 10) + 1,
        isFavorite: false,
        visitCount: Math.floor(Math.random() * 20)
      }))

      const promises = enrichedStores.map(store =>
        api.rooms.list(store.id).then(rooms => {
          const roomList = Array.isArray(rooms) ? rooms : []
          store.roomCount = roomList.length
          store.minPrice = roomList.length > 0
            ? Math.min(...roomList.map(r => r.hourlyPrice || 999))
            : 0
          return store
        }).catch(() => {
          store.roomCount = 0
          store.minPrice = 0
          return store
        })
      )

      Promise.all(promises).then(updatedStores => {
        this.setData({
          stores: updatedStores,
          filteredStores: updatedStores,
          loading: false
        })
      })
    }).catch(err => {
      console.error('加载店铺失败:', err)
      this.setData({ loading: false })
    })
  },

  // WXML 绑定方法
  onSearchInput(e) {
    const keyword = e.detail.value.trim()
    this.setData({ searchKeyword: keyword })
    this.applyFilter(keyword)
  },

  onSearch(e) {
    const keyword = e.detail.value.trim()
    this.setData({ searchKeyword: keyword })
    this.applyFilter(keyword)
  },

  sortStores(e) {
    const value = e.detail.value || e.currentTarget.dataset.value || 'all'
    this.setData({ sortBy: value })
    this.applyFilter()
  },

  applyFilter(keyword) {
    const keyword1 = keyword || this.data.searchKeyword.trim().toLowerCase()
    let filtered = [...this.data.stores]

    // 排序
    switch (this.data.sortBy) {
      case 'nearest':
        filtered.sort((a, b) => (a.distance || 0) - (b.distance || 0))
        break
      case 'lowest':
        filtered.sort((a, b) => (a.minPrice || 0) - (b.minPrice || 0))
        break
    }

    // 搜索过滤
    if (keyword1) {
      filtered = filtered.filter(store =>
        (store.name && store.name.toLowerCase().includes(keyword1)) ||
        (store.address && store.address.toLowerCase().includes(keyword1))
      )
    }

    this.setData({ filteredStores: filtered })
  },

  navigateToStoreDetail(e) {
    const storeId = e.currentTarget.dataset.id || (e.detail && e.detail.storeId)
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${storeId}` })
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
      title: '主机游戏预订 - 店铺列表',
      path: '/pages/stores/stores'
    }
  }
})
