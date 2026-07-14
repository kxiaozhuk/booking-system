// pages/searches/services.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    currentUser: null,
    stores: [],
    searchKeyword: '',
    filteredItems: [],
    searchType: 'all',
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
      const enrichedStores = storeList.map(store => ({
        ...store,
        status: store.status === 0 ? 'active' : 'inactive',
        type: 'store',
        minPrice: 0,
        roomCount: 0,
        distance: Math.floor(Math.random() * 10) + 1,
        isFavorite: false,
        visitCount: Math.floor(Math.random() * 20)
      }))

      // 加载每个店铺的房间信息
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
          filteredItems: this.filterStores(updatedStores, this.data.searchType),
          loading: false
        })
      })
    }).catch(err => {
      console.error('加载数据失败:', err)
      this.setData({ loading: false })
    })
  },

  switchSearchType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      searchType: type,
      filteredItems: this.filterStores(this.data.stores, type)
    })
  },

  onSearch(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: e.detail.value })
    this.applyFilters(keyword)
  },

  onSearchCancel() {
    this.setData({ searchKeyword: '' })
    this.applyFilters('')
  },

  onSearchConfirm(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: e.detail.value })
    this.applyFilters(keyword)
  },

  applyFilters(keyword = '') {
    const keyword1 = keyword || this.data.searchKeyword.trim().toLowerCase()
    this.setData({
      filteredItems: this.filterStores(this.data.stores, this.data.searchType, keyword1)
    })
  },

  filterStores(stores, searchType, keyword = '') {
    let filtered = [...stores]

    switch (searchType) {
      case 'nearest':
        filtered = [...stores].sort((a, b) => a.distance - b.distance)
        break
      case 'lowest':
        filtered = [...stores].sort((a, b) => a.minPrice - b.minPrice)
        break
      case 'frequent':
        filtered = [...stores].sort((a, b) => b.visitCount - a.visitCount)
        break
      case 'favorite':
        filtered = stores.filter(store => store.isFavorite)
        break
    }

    if (keyword) {
      filtered = filtered.filter(store =>
        (store.name && store.name.toLowerCase().includes(keyword)) ||
        (store.address && store.address.toLowerCase().includes(keyword)) ||
        (store.description && store.description.toLowerCase().includes(keyword))
      )
    }

    return filtered
  },

  navigateToStoreDetail(e) {
    const storeId = e.detail ? e.detail.storeId : e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${storeId}` })
  },

  quickBook(e) {
    const store = e.currentTarget.dataset.item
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
    wx.navigateTo({ url: `/pages/store-detail/store-detail?id=${store.id}` })
  },

  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: '主机游戏预订服务',
      path: '/pages/searches/services'
    }
  }
})
