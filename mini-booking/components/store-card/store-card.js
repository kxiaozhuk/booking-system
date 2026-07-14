// components/store-card/store-card.js
Component({
  properties: {
    store: {
      type: Object,
      value: {},
      observer: 'updateActiveStatus'
    }
  },

  data: {
    isActive: false
  },

  lifetimes: {
    attached() {
      this.updateActiveStatus(this.properties.store)
    }
  },

  methods: {
    updateActiveStatus(store) {
      if (!store) return
      const status = store.status
      // 兼容多种状态值格式：'active'/'ACTIVE'/'OPEN'/1/true
      const isActive = status === 'active' || status === 'ACTIVE' ||
                       status === 'OPEN' || status === 1 || status === true
      this.setData({ isActive })
    },

    onTap() {
      this.triggerEvent('tap', {
        storeId: this.properties.store.id
      })
    }
  }
});
