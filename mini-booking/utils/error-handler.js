// utils/error-handler.js - 统一错误处理工具

/**
 * 通用错误处理
 * @param {Error|string} err - 错误对象或字符串
 * @param {string} context - 错误上下文描述
 * @param {object} options - 可选配置
 * @param {boolean} options.showToast - 是否显示 toast（默认 true）
 * @param {string} options.fallbackMsg - 自定义错误提示
 * @param {function} options.onError - 额外回调
 */
const handleError = (err, context = '', options = {}) => {
  const {
    showToast = true,
    fallbackMsg = '操作失败，请重试',
    onError = null
  } = options

  const errMsg = err && err.message ? err.message : (err || fallbackMsg)
  const prefix = context ? `[${context}] ` : ''
  console.error(`${prefix}${errMsg}`, err && err.stack ? err.stack : '')

  if (showToast) {
    const displayMsg = context ? `${errMsg}` : fallbackMsg
    wx.showToast({ title: displayMsg, icon: 'none', duration: 2000 })
  }

  if (typeof onError === 'function') {
    onError(err, context)
  }
}

/**
 * 网络错误专用处理
 */
const handleNetworkError = (err, context = '') => {
  console.error(`[${context || 'Network'}]`, err)
  wx.showToast({ title: '网络连接失败，请检查网络', icon: 'none', duration: 2000 })
}

/**
 * 安全的 API 调用包装器
 * 自动处理错误，支持 loading 状态和降级方案
 * @param {Promise} apiCall - API 调用 Promise
 * @param {object} options
 * @param {string} options.context - 错误上下文
 * @param {boolean} options.showLoading - 是否显示 loading
 * @param {function} options.onSuccess - 成功回调
 * @param {function} options.onFallback - 降级回调（API 失败时执行）
 * @param {string} options.fallbackMsg - 降级 toast 提示
 */
const safeApiCall = (apiCall, options = {}) => {
  const {
    context = '',
    showLoading = false,
    onSuccess = null,
    onFallback = null,
    fallbackMsg = ''
  } = options

  if (showLoading) wx.showLoading({ title: '加载中...', mask: true })

  return apiCall.then(res => {
    if (showLoading) wx.hideLoading()
    if (typeof onSuccess === 'function') onSuccess(res)
    return res
  }).catch(err => {
    if (showLoading) wx.hideLoading()
    handleError(err, context, { showToast: !fallbackMsg })
    if (fallbackMsg) {
      wx.showToast({ title: fallbackMsg, icon: 'none', duration: 2000 })
    }
    if (typeof onFallback === 'function') onFallback(err)
    throw err
  })
}

module.exports = {
  handleError,
  handleNetworkError,
  safeApiCall
}
