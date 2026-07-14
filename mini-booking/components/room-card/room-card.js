// components/room-card/room-card.js
Component({
  properties: {
    room: {
      type: Object,
      value: null
    },
    showAdmin: {
      type: Boolean,
      value: false
    }
  },

  data: {
    statusText: ''
  },

  lifetimes: {
    attached() {
      this.updateStatusText()
    }
  },

  observers: {
    'room.status': function(status) {
      this.updateStatusText(status)
    }
  },

  methods: {
    updateStatusText(status) {
      const room = this.properties.room
      const roomStatus = status !== undefined ? status : (room ? room.status : undefined)

      // 兼容数字和字符串两种状态格式
      // DB: 1=空闲, 2=已预订, 3=使用中, 4=不可订
      // 旧格式: 'available', 'occupied', 'maintenance', 'unavailable'
      const statusTexts = {
        1: '空闲', 2: '已预订', 3: '使用中', 4: '不可订',
        'available': '可预订', 'occupied': '使用中',
        'maintenance': '维护中', 'unavailable': '不可订'
      }

      this.setData({
        statusText: statusTexts[roomStatus] || '未知状态'
      })
    },

    handleCardTap() {
      const room = this.properties.room
      if (!room || !room.id) {
        console.error('room 数据无效:', room)
        return
      }
      this.triggerEvent('tap', { room: room })
    },

    previewImage() {
      const room = this.properties.room
      if (!room || !room.roomImage) {
        wx.showToast({ title: '暂无图片', icon: 'none' })
        return
      }
      wx.previewImage({
        current: room.roomImage,
        urls: [room.roomImage]
      })
    },

    editImage() {
      const room = this.properties.room
      this.triggerEvent('editimage', { roomId: room ? room.id : null })
    }
  }
})
