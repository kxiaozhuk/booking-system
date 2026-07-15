// pages/admin/store-gallery/store-gallery.js
const app = getApp()
const api = require('../../../utils/api')
const config = require('../../../utils/config')

Page({
  data: {
    storeId: null,
    store: {},
    gallery: [],
    showPreview: false,
    previewIndex: 0,
    loading: true
  },

  onLoad(options) {
    const storeId = parseInt(options.id)
    if (!storeId) {
      wx.showToast({ title: '参数错误', icon: 'error' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({ storeId: storeId })
    this.loadStoreInfo(storeId)
    this.loadGallery(storeId)
  },

  loadStoreInfo(storeId) {
    api.stores.list(config.defaultTenantCode).then(stores => {
      const storeList = Array.isArray(stores) ? stores : []
      const store = storeList.find(s => s.id === storeId)
      if (!store) {
        wx.showToast({ title: '店铺不存在', icon: 'error' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }
      this.setData({ store: store, loading: false })
      wx.setNavigationBarTitle({ title: `${store.name} - 相册管理` })
    }).catch(() => {
      this.setData({ loading: false })
    })
  },

  loadGallery(storeId) {
    // 优先从后端 API 加载相册数据
    api.stores.getAlbum(storeId).then(albumData => {
      let gallery = []
      if (albumData) {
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
      this.setData({ gallery })
    }).catch(() => {
      // API 失败时降级到本地存储
      const galleryKey = `store_gallery_${storeId}`
      const gallery = wx.getStorageSync(galleryKey) || []
      this.setData({ gallery })
    })
  },

  syncGalleryToServer() {
    const galleryKey = `store_gallery_${this.data.storeId}`
    const albumDir = JSON.stringify(this.data.gallery)
    // 同时更新本地存储和远端 API
    wx.setStorageSync(galleryKey, this.data.gallery)
    api.stores.updateAlbum(this.data.storeId, albumDir).catch(err => {
      console.error('同步相册到服务器失败:', err)
    })
  },

  addImage() {
    this.showAddOptions()
  },

  showImageInfo(e) {
    const index = e.currentTarget.dataset.index
    const img = this.data.gallery[index]
    wx.showModal({
      title: '图片信息',
      content: img || '暂无图片',
      showCancel: false
    })
  },

  showAddOptions() {
    wx.showActionSheet({
      itemList: ['从相册选择', '拍照'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.addImageFromAlbum()
        } else if (res.tapIndex === 1) {
          this.addImageFromCamera()
        }
      }
    })
  },

  addImageFromAlbum() {
    this.addImageWithSource(['album'])
  },

  addImageFromCamera() {
    this.addImageWithSource(['camera'])
  },

  addImageFromAlbumLegacy() {
    this.addImageWithSource(['album'])
  },

  addImageFromCameraLegacy() {
    this.addImageWithSource(['camera'])
  },

  compressImage(filePath) {
    return new Promise((resolve, reject) => {
      wx.compressImage({
        src: filePath,
        quality: 80,
        success: (res) => resolve(res.tempFilePath),
        fail: (error) => reject(error)
      })
    })
  },

  addImageWithSource(sourceType) {
    const remainingCount = 10 - this.data.gallery.length

    if (remainingCount === 0) {
      wx.showToast({ title: '相册已满，最多10张图片', icon: 'error' })
      return
    }

    wx.showLoading({ title: '选择图片中...' })

    wx.chooseMedia({
      count: remainingCount,
      mediaType: ['image'],
      sourceType: sourceType,
      success: async (res) => {
        try {
          wx.showLoading({ title: '处理图片中...' })

          const tempFiles = res.tempFiles
          const processedFiles = []

          for (let i = 0; i < tempFiles.length; i++) {
            const file = tempFiles[i]
            if (file.size > 5 * 1024 * 1024) {
              wx.showToast({ title: `第${i + 1}张图片过大，超过5MB`, icon: 'error' })
              continue
            }
            try {
              const compressedPath = await this.compressImage(file.tempFilePath)
              const savedPath = await this.saveImageToStoreDirectory(compressedPath, file.tempFilePath.split('.').pop())
              processedFiles.push(savedPath)
            } catch (error) {
              console.error('图片处理失败:', error)
            }
          }

          if (processedFiles.length === 0) {
            wx.hideLoading()
            return
          }

          const newGallery = [...this.data.gallery, ...processedFiles]
          this.setData({ gallery: newGallery })
          this.syncGalleryToServer()
          wx.hideLoading()
          wx.showToast({ title: `成功添加${processedFiles.length}张图片`, icon: 'success' })
        } catch (error) {
          wx.hideLoading()
          console.error('处理图片失败:', error)
        }
      },
      fail: (err) => {
        wx.hideLoading()
        if (err.errMsg && err.errMsg.includes('cancel')) return
        wx.showToast({ title: '选择图片失败', icon: 'error' })
      }
    })
  },

  saveImageToStoreDirectory(tempFilePath, fileExtension) {
    return new Promise((resolve, reject) => {
      const store = this.data.store
      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 1000)
      const fileName = `img_${timestamp}_${random}.${fileExtension || 'jpg'}`
      const targetDir = `images/stores/${this.data.storeId}/`
      const targetPath = targetDir + fileName

      wx.getFileSystemManager().copyFile({
        srcPath: tempFilePath,
        destPath: targetPath,
        success: () => {
          console.log('图片保存成功:', targetPath)
          resolve(targetPath)
        },
        fail: () => {
          resolve(tempFilePath)
        }
      })
    })
  },

  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const imageToDelete = this.data.gallery[index]

    wx.showModal({
      title: '确认删除',
      content: index === 0 && this.data.gallery.length > 1 ? '当前是封面图片，删除后下一张将自动成为封面' : '确定要删除这张图片吗？',
      confirmText: '删除',
      confirmColor: '#ff3b30',
      success: (res) => {
        if (res.confirm) {
          if (imageToDelete && imageToDelete.startsWith('images/stores/')) {
            wx.getFileSystemManager().unlink({
              filePath: imageToDelete,
              success: () => console.log('文件删除成功'),
              fail: () => {}
            })
          }
          const newGallery = this.data.gallery.filter((_, i) => i !== index)
          this.setData({ gallery: newGallery })
          this.syncGalleryToServer()
          wx.showToast({ title: '删除成功', icon: 'success' })
        }
      }
    })
  },

  setCover(e) {
    const index = e.currentTarget.dataset.index
    if (index === 0) {
      wx.showToast({ title: '当前已是封面', icon: 'none' })
      return
    }
    const newGallery = [...this.data.gallery]
    const [selectedImage] = newGallery.splice(index, 1)
    newGallery.unshift(selectedImage)
    this.setData({ gallery: newGallery })
    this.syncGalleryToServer()
    wx.showToast({ title: '封面设置成功', icon: 'success' })
  },

  previewImage(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ showPreview: true, previewIndex: index })
  },

  closePreview() {
    this.setData({ showPreview: false })
  },

  onPreviewChange(e) {
    this.setData({ previewIndex: e.detail.current })
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadGallery(this.data.storeId)
    wx.stopPullDownRefresh()
  },

  onShareAppMessage() {
    return {
      title: `${this.data.store.name} - 相册`,
      path: `/pages/admin/store-gallery/store-gallery?id=${this.data.storeId}`
    }
  }
})
