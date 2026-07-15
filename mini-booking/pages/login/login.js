// pages/login/login.js
const app = getApp()
const api = require('../../utils/api')
const config = require('../../utils/config')

Page({
  data: {
    phone: '',
    code: '',
    codeSending: false,
    countdown: 0,
    logging: false,
    agreed: false
  },

  onLoad() {
    if (app.globalData.currentUser) {
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value })
  },

  validatePhone() {
    const phoneRegex = /^1[3-9]\d{9}$/
    return phoneRegex.test(this.data.phone)
  },

  sendCode() {
    if (!this.validatePhone()) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'error' })
      return
    }

    this.setData({ codeSending: true })

    api.auth.sendCode(this.data.phone).then(res => {
      wx.showToast({ title: '验证码已发送（测试码: 123456）', icon: 'success' })
      this.setData({ codeSending: false, countdown: 60 })
      this.startCountdown()
    }).catch(err => {
      this.setData({ codeSending: false })
      console.error('发送验证码失败:', err)
    })
  },

  startCountdown() {
    this._countdownTimer = setInterval(() => {
      const countdown = this.data.countdown - 1
      this.setData({ countdown })
      if (countdown <= 0) {
        clearInterval(this._countdownTimer)
        this._countdownTimer = null
      }
    }, 1000)
  },

  onUnload() {
    if (this._countdownTimer) {
      clearInterval(this._countdownTimer)
      this._countdownTimer = null
    }
  },

  onAgreementChange(e) {
    this.setData({ agreed: e.detail.value.includes('agreed') })
  },

  toggleAgreement() {
    this.setData({ agreed: !this.data.agreed })
  },

  /**
   * 根据角色列表自动选择最高等级角色
   * 优先级：tenant_admin > store_manager > customer
   */
  resolveRole(user) {
    const rolesRaw = user.roles || (user.role ? [user.role] : ['CUSTOMER'])
    const roles = rolesRaw.map(r => (r || '').toUpperCase())
    if (roles.includes('TENANT_ADMIN')) return 'TENANT_ADMIN'
    if (roles.includes('STORE_MANAGER')) return 'STORE_MANAGER'
    return 'CUSTOMER'
  },

  login() {
    if (!this.validatePhone()) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'error' })
      return
    }
    if (!this.data.code || this.data.code.length !== 6) {
      wx.showToast({ title: '请输入6位验证码', icon: 'error' })
      return
    }
    if (!this.data.agreed) {
      wx.showToast({ title: '请同意用户协议', icon: 'error' })
      return
    }

    this.setData({ logging: true })

    // 调用后端登录API
    api.auth.phoneLogin(this.data.phone, this.data.code, config.defaultTenantCode).then(res => {
      this.setData({ logging: false })

      if (res.token && res.user) {
        // 自动选择最高等级角色
        const role = this.resolveRole(res.user)
        res.user.role = role

        // 保存登录状态
        app.login(res.user, res.token)

        wx.showToast({ title: '登录成功', icon: 'success', duration: 800 })

        // 登录成功后返回原页面
        setTimeout(() => {
          const redirect = wx.getStorageSync('loginRedirect')
          if (redirect) {
            wx.removeStorageSync('loginRedirect')
            wx.reLaunch({ url: redirect })
          } else {
            wx.switchTab({ url: '/pages/index/index' })
          }
        }, 800)
      }
    }).catch(err => {
      this.setData({ logging: false })
      console.error('登录失败:', err)
    })
  },

  wechatLogin() {
    wx.showToast({ title: '微信登录功能开发中', icon: 'none' })
  },

  showUserAgreement() {
    wx.showModal({
      title: '用户协议',
      content: '本平台提供主机游戏房间预订服务，用户需遵守相关使用条款...',
      showCancel: false
    })
  },

  showPrivacyPolicy() {
    wx.showModal({
      title: '隐私政策',
      content: '我们重视用户隐私，承诺保护用户个人信息安全...',
      showCancel: false
    })
  }
})
