// pages/admin/admin-stores.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    stores: [],
    loading: true,
    showEditModal: false,
    isEditing: false,
    currentStoreId: null,
    formData: {},
    statusIndex: 0,
    statusOptions: ['营业中', '休息中']
  },

  onLoad() {
    this.checkPermission()
    this.loadStores()
  },

  onShow() {
    if (app.isAdmin()) {
      this.loadStores()
    }
  },

  checkPermission() {
    const currentUser = app.globalData.currentUser
    if (!currentUser || !app.isAdmin()) {
      wx.showModal({
        title: '权限不足',
        content: '您没有权限访问此页面',
        showCancel: false,
        success: () => wx.navigateBack()
      })
    }
  },

  loadStores() {
    this.setData({ loading: true })

    api.stores.list(config.defaultTenantCode).then(stores => {
      const storeList = Array.isArray(stores) ? stores : []
      // 映射status为WXML兼容格式
      const mappedStores = storeList.map(s => ({ ...s, status: s.status === 0 ? 'active' : 'inactive' }))

      const promises = mappedStores.map(store =>
        api.rooms.list(store.id).then(rooms => {
          const roomList = Array.isArray(rooms) ? rooms : []
          store.roomCount = roomList.length
          store.todayOrders = 0
          store.monthlyRevenue = '0.00'
          return store
        }).catch(() => {
          store.roomCount = 0
          return store
        })
      )

      Promise.all(promises).then(enrichedStores => {
        this.setData({ stores: enrichedStores, loading: false })
      })
    }).catch(err => {
      console.error('加载店铺失败:', err)
      this.setData({ loading: false })
    })
  },

  addStore() {
    this.setData({
      showEditModal: true,
      isEditing: false,
      formData: {
        name: '', address: '', phone: '',
        openTime: '10:00:00', closeTime: '23:00:00',
        description: '', status: 0, image: ''
      },
      statusIndex: 0
    })
  },

  editStore(e) {
    const storeId = e.currentTarget.dataset.id
    const store = this.data.stores.find(s => s.id == storeId)

    if (store) {
      const formData = {
        name: store.name || '',
        address: store.address || '',
        phone: store.phone || '',
        openTime: store.openTime || '10:00:00',
        closeTime: store.closeTime || '23:00:00',
        description: store.description || '',
        status: store.status || 0,
        image: store.image || ''
      }

      this.setData({
        showEditModal: true,
        isEditing: true,
        currentStoreId: storeId,
        formData: formData,
        statusIndex: store.status === 0 ? 0 : 1
      })
    }
  },

  deleteStore(e) {
    const storeId = e.currentTarget.dataset.id
    const store = this.data.stores.find(s => s.id === storeId)

    wx.showModal({
      title: '确认删除',
      content: `确定要删除店铺"${store ? store.name : ''}"吗？`,
      confirmText: '删除',
      confirmColor: '#fa5151',
      success: (res) => {
        if (res.confirm) {
          api.stores.delete(storeId).then(() => {
            api.clearCache()
            wx.showToast({ title: '删除成功', icon: 'success' })
            this.loadStores()
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'error' })
          })
        }
      }
    })
  },

  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value || e.detail
    this.setData({ ['formData.' + field]: value })
  },

  onStatusChange(e) {
    const index = parseInt(e.detail.value)
    this.setData({
      statusIndex: index,
      'formData.status': index === 0 ? 0 : 1
    })
  },

  saveStore() {
    const formData = this.data.formData

    if (!formData.name || !formData.address || !formData.phone) {
      wx.showToast({ title: '请填写完整信息', icon: 'error' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    if (this.data.isEditing) {
      api.stores.update(this.data.currentStoreId, formData).then(() => {
        api.clearCache()
        wx.hideLoading()
        this.closeModal()
        this.loadStores()
        wx.showToast({ title: '保存成功', icon: 'success' })
      }).catch(() => {
        wx.hideLoading()
        wx.showToast({ title: '保存失败', icon: 'error' })
      })
    } else {
      formData.tenantCode = config.defaultTenantCode
      api.stores.create(formData).then(() => {
        api.clearCache()
        wx.hideLoading()
        this.closeModal()
        this.loadStores()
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
      isEditing: false,
      currentStoreId: null,
      formData: {},
      statusIndex: 0
    })
  },

  // 图片相关方法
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

  previewStoreImage() {
    const img = this.data.formData.image
    if (img) { wx.previewImage({ current: img, urls: [img] }) }
  },

  previewFormImage() {
    const img = this.data.formData.image
    if (img) { wx.previewImage({ current: img, urls: [img] }) }
  },

  showImageInfo() {
    const img = this.data.formData.image
    wx.showModal({
      title: '图片信息',
      content: img || '暂无图片',
      showCancel: false
    })
  },

  removeImage() {
    this.setData({ 'formData.image': '' })
    wx.showToast({ title: '图片已移除', icon: 'success' })
  },

  stopPropagation() {},

  manageGallery(e) {
    const storeId = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/admin/store-gallery/store-gallery?id=${storeId}` })
  },

  goToOrderManage() {
    wx.navigateTo({ url: '/pages/admin/order-manage/order-manage' })
  },

  onPullDownRefresh() {
    this.loadStores()
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: '店铺管理',
      path: '/pages/admin/admin-stores'
    }
  }
})
