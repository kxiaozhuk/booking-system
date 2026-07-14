// utils/auth.js - 认证工具
const app = getApp()

/**
 * 检查是否已登录，未登录则提示并跳转
 * @returns {boolean} 是否已登录
 */
const requireLogin = () => {
  if (!app.globalData.currentUser) {
    wx.showModal({
      title: '请先登录',
      content: '您需要登录后才能使用此功能',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({ url: '/pages/login/login' })
        }
      }
    })
    return false
  }
  return true
}

/**
 * 检查是否有管理员权限
 * @returns {boolean}
 */
const requireAdmin = () => {
  if (!app.isAdmin()) {
    wx.showModal({
      title: '权限不足',
      content: '您没有管理员权限',
      showCancel: false,
      success: () => wx.navigateBack()
    })
    return false
  }
  return true
}

/**
 * 检查是否为租户管理员
 * @returns {boolean}
 */
const requireTenantAdmin = () => {
  if (!app.isTenantAdmin()) {
    wx.showModal({
      title: '权限不足',
      content: '只有租户管理员才能访问',
      showCancel: false,
      success: () => wx.navigateBack()
    })
    return false
  }
  return true
}

module.exports = {
  requireLogin,
  requireAdmin,
  requireTenantAdmin
}
