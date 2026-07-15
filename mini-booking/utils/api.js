// utils/api.js - API请求封装
const config = require('./config');

/**
 * 封装的请求方法
 * @param {string} url - 请求路径（相对路径，如 /api/stores）
 * @param {object} options - 请求参数
 * @param {string} options.method - 请求方法 GET/POST/PUT/DELETE
 * @param {object} options.data - 请求体数据
 * @param {boolean} options.auth - 是否需要认证（默认true）
 * @param {boolean} options.showLoading - 是否显示加载提示（默认true）
 */
const request = (url, options = {}) => {
  const {
    method = 'GET',
    data = {},
    auth = true,
    showLoading = true,
  } = options;

  if (showLoading) {
    wx.showLoading({ title: '加载中...', mask: true });
  }

  const header = {
    'Content-Type': 'application/json',
  };

  // 添加认证Token
  if (auth) {
    const token = wx.getStorageSync('token') || '';
    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }
  }

  const fullUrl = config.baseUrl + url;

  return new Promise((resolve, reject) => {
    wx.request({
      url: fullUrl,
      method: method,
      data: data,
      header: header,
      timeout: config.timeout,
      success: (res) => {
        if (showLoading) wx.hideLoading();

        if (res.statusCode === 200) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          // Token过期或无效，清除登录状态，保存当前页面路径
          wx.removeStorageSync('token');
          wx.removeStorageSync('currentUser');
          // 保存当前页面路径，登录后可返回
          const pages = getCurrentPages();
          if (pages.length > 0) {
            const currentPage = pages[pages.length - 1];
            const fullPath = '/' + currentPage.route + (currentPage.options ? '?' + Object.keys(currentPage.options).map(k => k + '=' + currentPage.options[k]).join('&') : '');
            wx.setStorageSync('loginRedirect', fullPath);
          }
          wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' });
          setTimeout(() => {
            wx.redirectTo({ url: '/pages/login/login' });
          }, 1500);
          reject(new Error('Unauthorized'));
        } else {
          const msg = (res.data && res.data.message) ? res.data.message : '请求失败';
          wx.showToast({ title: msg, icon: 'none' });
          reject(new Error(msg));
        }
      },
      fail: (err) => {
        if (showLoading) wx.hideLoading();
        wx.showToast({ title: '网络请求失败，请检查网络', icon: 'none' });
        reject(err);
      },
    });
  });
};

// API方法封装
const api = {
  // ========== 认证相关 ==========
  auth: {
    // 发送短信验证码
    sendCode: (phone) => request('/api/auth/send-code', {
      method: 'POST',
      data: { phone },
      auth: false,
    }),

    // 手机号+验证码登录
    phoneLogin: (phone, code, tenantCode) => request('/api/auth/phone-login', {
      method: 'POST',
      data: { phone, code, tenantCode },
      auth: false,
    }),

    // 微信登录
    wxLogin: (openid, phone, tenantCode) => request('/api/auth/wx-login', {
      method: 'POST',
      data: { openid, phone, tenantCode },
      auth: false,
    }),
  },

  // ========== 店铺相关 ==========
  stores: {
    list: (tenantCode, forceRefresh) => {
      const app = getApp()
      // 使用缓存减少重复请求
      if (!forceRefresh && app.globalData.storesCache) {
        return Promise.resolve(app.globalData.storesCache)
      }
      let url = '/api/stores'
      if (tenantCode) url += `?tenantCode=${tenantCode}`
      return request(url).then(stores => {
        app.globalData.storesCache = Array.isArray(stores) ? stores : []
        return app.globalData.storesCache
      })
    },

    detail: (id) => request(`/api/stores/${id}`, { method: 'GET' }),

    create: (store) => request('/api/stores', {
      method: 'POST',
      data: store,
    }),

    update: (id, store) => request(`/api/stores/${id}`, {
      method: 'PUT',
      data: store,
    }),

    delete: (id) => request(`/api/stores/${id}`, {
      method: 'DELETE',
    }),

    getAlbum: (id) => request(`/api/stores/${id}/album`),

    updateAlbum: (id, albumDir) => request(`/api/stores/${id}/album`, {
      method: 'POST',
      data: { albumDir },
    }),
  },

  // ========== 房间相关 ==========
  rooms: {
    list: (storeId, forceRefresh) => {
      const app = getApp()
      const cacheKey = storeId || '_all'
      // 使用缓存减少重复请求
      if (!forceRefresh && app.globalData.roomsCache && app.globalData.roomsCache[cacheKey]) {
        return Promise.resolve(app.globalData.roomsCache[cacheKey])
      }
      let url = '/api/rooms'
      if (storeId) url += `?storeId=${storeId}`
      return request(url).then(rooms => {
        const list = Array.isArray(rooms) ? rooms : []
        app.globalData.roomsCache = app.globalData.roomsCache || {}
        app.globalData.roomsCache[cacheKey] = list
        return list
      })
    },

    detail: (id) => request(`/api/rooms/${id}`),

    create: (room) => request('/api/rooms', {
      method: 'POST',
      data: room,
    }),

    update: (id, room) => request(`/api/rooms/${id}`, {
      method: 'PUT',
      data: room,
    }),

    delete: (id) => request(`/api/rooms/${id}`, {
      method: 'DELETE',
    }),

    updateImage: (id, roomImage) => request(`/api/rooms/${id}/image`, {
      method: 'POST',
      data: { roomImage },
    }),
  },

  // ========== 订单相关 ==========
  orders: {
    list: (params = {}) => {
      const queryParts = [];
      if (params.storeId) queryParts.push(`storeId=${params.storeId}`);
      if (params.status) queryParts.push(`status=${params.status}`);
      if (params.roomId) queryParts.push(`roomId=${params.roomId}`);
      if (params.bookingDate) queryParts.push(`bookingDate=${params.bookingDate}`);
      if (params.userId) queryParts.push(`userId=${params.userId}`);
      const query = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
      return request(`/api/orders${query}`);
    },

    // 查询指定房间在指定日期的时间段占用情况
    bookSlots: (roomId, bookingDate) => {
      return request(`/api/orders/slots?roomId=${roomId}&bookingDate=${bookingDate}`);
    },

    detail: (id) => request(`/api/orders/${id}`),

    create: (orderData) => request('/api/orders', {
      method: 'POST',
      data: orderData,
    }),

    updateStatus: (id, status) => request(`/api/orders/${id}/status?status=${status}`, {
      method: 'PUT',
    }),
  },

  // ========== 支付相关 ==========
  payment: {
    create: (orderId, payMethod) => request('/api/pay/create', {
      method: 'POST',
      data: { orderId, payMethod },
    }),

    confirm: (orderId, payMethod) => request('/api/pay/confirm', {
      method: 'POST',
      data: { orderId, payMethod },
    }),

    notify: (orderId, payMethod) => request('/api/pay/notify', {
      method: 'POST',
      data: { orderId, payMethod },
    }),
  },

  // ========== 优惠券相关 ==========
  coupons: {
    list: () => request('/api/coupons'),

    validate: (code) => request('/api/coupons/validate', {
      method: 'POST',
      data: { code },
    }),
  },

  // ========== 用户相关 ==========
  users: {
    list: (phone) => {
      let url = '/api/users'
      if (phone) url += `?phone=${phone}`
      return request(url)
    },

    detail: (id) => request(`/api/users/${id}`),

    create: (userData) => request('/api/users', {
      method: 'POST',
      data: userData,
    }),

    update: (id, userData) => request(`/api/users/${id}`, {
      method: 'PUT',
      data: userData,
    }),

    delete: (id) => request(`/api/users/${id}`, {
      method: 'DELETE',
    }),
  },

  // ========== 缓存管理 ==========
  clearCache() {
    const app = getApp()
    app.globalData.storesCache = null
    app.globalData.roomsCache = null
  },
};

module.exports = api;
