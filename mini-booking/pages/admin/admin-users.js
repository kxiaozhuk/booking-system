// pages/admin/admin-users.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    users: [],
    filteredUsers: [],
    currentTab: 'all',
    searchKeyword: '',
    stats: { total: 0, customers: 0, managers: 0, admins: 0 },
    loading: true,

    showEditModal: false,
    editingUser: {},
    roleIndex: 0,
    roleOptions: [
      { value: 'CUSTOMER', text: '普通用户' },
      { value: 'STORE_MANAGER', text: '店长' },
      { value: 'TENANT_ADMIN', text: '管理员' }
    ]
  },

  onLoad() {
    this.checkAuth()
    this.loadUsers()
  },

  onShow() {
    if (app.isTenantAdmin()) this.loadUsers()
  },

  checkAuth() {
    if (!app.isTenantAdmin()) {
      wx.showModal({
        title: '权限不足',
        content: '只有管理员才能访问用户管理',
        showCancel: false,
        success: () => wx.switchTab({ url: '/pages/index/index' })
      })
    }
  },

  loadUsers() {
    this.setData({ loading: true })

    // 从后台 API 获取该租户下所有用户
    api.users.list().then(users => {
      const userList = (Array.isArray(users) ? users : []).map(u => ({
        ...u,
        role: (u.role || 'CUSTOMER').toUpperCase()
      }))
      this.setData({ users: userList, loading: false })
      this.calculateStats(userList)
      this.applyFilter()
    }).catch(() => {
      // API 失败时兜底使用本地数据
      this.loadLocalUsers()
    })
  },

  loadLocalUsers() {
    const storedUsers = wx.getStorageSync('users') || []
    const currentUser = app.globalData.currentUser
    let users = [...storedUsers]

    // 从订单提取下单客户
    const orders = app.globalData.orders || []
    orders.forEach(o => {
      if (o.contactPhone && !users.find(u => u.phone === o.contactPhone)) {
        users.push({
          id: o.userId || `order_${o.id}`,
          name: o.contactName || '未知',
          phone: o.contactPhone,
          role: 'CUSTOMER'
        })
      }
    })

    // 确保当前用户在内
    if (currentUser && !users.find(u => u.phone === currentUser.phone)) {
      users.push({
        id: currentUser.id || Date.now(),
        name: currentUser.name || '未知',
        phone: currentUser.phone || '',
        role: (currentUser.role || 'CUSTOMER').toUpperCase()
      })
    }

    this.setData({ users, loading: false })
    this.calculateStats(users)
    this.applyFilter()
  },

  calculateStats(users) {
    const roleCount = (role) => users.filter(u => u.role === role).length
    this.setData({
      stats: {
        total: users.length,
        customers: roleCount('CUSTOMER'),
        managers: roleCount('STORE_MANAGER'),
        admins: roleCount('TENANT_ADMIN')
      }
    })
  },

  applyFilter() {
    const tab = this.data.currentTab
    let filtered = this.data.users

    // 角色筛选
    if (tab !== 'all') {
      filtered = this.data.users.filter(u => u.role === tab)
    }

    // 搜索关键词
    const keyword = this.data.searchKeyword.trim().toLowerCase()
    if (keyword) {
      filtered = filtered.filter(u =>
        (u.name && u.name.toLowerCase().includes(keyword)) ||
        (u.phone && u.phone.includes(keyword))
      )
    }

    this.setData({ filteredUsers: filtered })
  },

  switchTab(e) {
    this.setData({ currentTab: e.currentTarget.dataset.tab }, () => this.applyFilter())
  },

  getRoleText(role) {
    const map = { 'TENANT_ADMIN': '管理员', 'STORE_MANAGER': '店长', 'CUSTOMER': '普通用户' }
    return map[role] || '用户'
  },

  getRoleClass(role) {
    const map = { 'TENANT_ADMIN': 'admin', 'STORE_MANAGER': 'manager', 'CUSTOMER': 'customer' }
    return map[role] || ''
  },

  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value }, () => this.applyFilter())
  },

  onSearchClear() {
    this.setData({ searchKeyword: '' }, () => this.applyFilter())
  },

  searchUsers() {
    this.applyFilter()
  },

  addUser() {
    this.setData({
      showEditModal: true,
      editingUser: { id: 'local_' + Date.now(), name: '', phone: '', role: 'CUSTOMER' },
      roleIndex: 0
    })
  },

  editUser(e) {
    const userId = e.currentTarget.dataset.id
    const user = this.data.users.find(u => u.id === userId)
    if (user) {
      const roleIdx = this.data.roleOptions.findIndex(r => r.value === user.role)
      this.setData({
        showEditModal: true,
        editingUser: { ...user },
        roleIndex: roleIdx >= 0 ? roleIdx : 0
      })
    }
  },

  closeEditModal() {
    this.setData({ showEditModal: false, editingUser: {} })
  },

  onNameInput(e) {
    this.setData({ 'editingUser.name': e.detail.value })
  },

  onPhoneInput(e) {
    this.setData({ 'editingUser.phone': e.detail.value })
  },

  onRoleChange(e) {
    const index = parseInt(e.detail.value)
    const role = this.data.roleOptions[index].value
    this.setData({ roleIndex: index, 'editingUser.role': role })
  },

  viewStoreOrders(e) {
    const storeId = e.currentTarget.dataset.storeId
    if (storeId) {
      wx.navigateTo({ url: `/pages/admin/admin-orders?storeId=${storeId}` })
    }
  },

  deleteUser(e) {
    const userId = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '确定要删除此用户吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '删除中...' })
          api.users.delete(userId).then(() => {
            wx.hideLoading()
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadUsers()
          }).catch(() => {
            wx.hideLoading()
            // API 失败时本地删除
            const users = this.data.users.filter(u => u.id !== userId)
            this.setData({ users })
            this.calculateStats(users)
            this.applyFilter()
            wx.showToast({ title: '已删除（本地）', icon: 'success' })
          })
        }
      }
    })
  },

  saveUser() {
    const user = this.data.editingUser
    if (!user.name || !user.phone) {
      wx.showToast({ title: '请填写姓名和手机号', icon: 'error' })
      return
    }

    const userData = { name: user.name, phone: user.phone, role: user.role }
    const isNewUser = typeof user.id === 'string' && user.id.startsWith('local_') || user.id > 1000000000000

    wx.showLoading({ title: '保存中...' })

    const apiCall = isNewUser
      ? api.users.create(userData)
      : api.users.update(user.id, userData)

    apiCall.then((remoteUser) => {
      wx.hideLoading()
      if (remoteUser) {
        let users = [...this.data.users]
        const idx = users.findIndex(u => u.id === user.id)
        const savedUser = { ...remoteUser, role: (remoteUser.role || user.role).toUpperCase() }
        if (idx >= 0) {
          users[idx] = savedUser
        } else {
          users.push(savedUser)
        }
        this.setData({ users, showEditModal: false, editingUser: {} })
        this.calculateStats(users)
        this.applyFilter()
      }
      wx.showToast({ title: '保存成功', icon: 'success' })
    }).catch(() => {
      wx.hideLoading()
      // API 失败时本地保存
      let users = [...this.data.users]
      const idx = users.findIndex(u => u.id === user.id)
      if (idx >= 0) {
        users[idx] = { ...users[idx], ...user }
      } else {
        user.id = `local_${Date.now()}`
        users.push(user)
      }
      this.setData({ users, showEditModal: false, editingUser: {} })
      this.calculateStats(users)
      this.applyFilter()
      wx.showToast({ title: '保存成功（本地）', icon: 'success' })
    })
  },

  stopPropagation() {},

  onPullDownRefresh() {
    this.loadUsers()
    wx.stopPullDownRefresh()
  }
})
