// utils/order-storage.js - 订单本地持久化工具
const STORAGE_KEY = 'orders';

/**
 * 获取本地持久化的订单列表
 */
const getLocalOrders = () => {
  try {
    const data = wx.getStorageSync(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('[OrderStorage] 读取订单失败:', e);
    return [];
  }
};

/**
 * 保存订单到本地持久化
 */
const saveLocalOrders = (orders) => {
  try {
    if (!Array.isArray(orders)) {
      console.warn('[OrderStorage] 保存失败: orders 不是数组');
      return false;
    }
    wx.setStorageSync(STORAGE_KEY, JSON.stringify(orders));
    return true;
  } catch (e) {
    console.error('[OrderStorage] 保存订单失败:', e);
    return false;
  }
};

/**
 * 查找本地订单
 */
const findLocalOrder = (orderId) => {
  const orders = getLocalOrders();
  return orders.find(o => o.id === orderId) || null;
};

/**
 * 添加或更新本地订单
 */
const upsertLocalOrder = (order) => {
  const orders = getLocalOrders();
  const idx = orders.findIndex(o => o.id === order.id);
  if (idx !== -1) {
    orders[idx] = { ...orders[idx], ...order };
  } else {
    orders.push(order);
  }
  saveLocalOrders(orders);
  return orders;
};

/**
 * 更新本地订单状态
 */
const updateLocalOrderStatus = (orderId, status, extra = {}) => {
  const orders = getLocalOrders();
  const idx = orders.findIndex(o => o.id === orderId);
  if (idx !== -1) {
    orders[idx] = { ...orders[idx], status, ...extra };
    saveLocalOrders(orders);
    return orders[idx];
  }
  return null;
};

/**
 * 合并远端订单与本地订单（以远端为准，本地做备份）
 */
const mergeOrders = (remoteOrders) => {
  if (!Array.isArray(remoteOrders) || remoteOrders.length === 0) {
    return getLocalOrders();
  }
  // 以远端数据为准，同时补全本地可能有但远端没有的（如购物车数据等）
  // 这里简单以远端覆盖本地
  saveLocalOrders(remoteOrders);
  return remoteOrders;
};

/**
 * 订单同步状态标记
 */
const SYNC_FLAG_KEY = 'order_sync_pending';

const markSyncPending = () => {
  wx.setStorageSync(SYNC_FLAG_KEY, true);
};

const clearSyncPending = () => {
  wx.removeStorageSync(SYNC_FLAG_KEY);
};

const hasSyncPending = () => {
  return !!wx.getStorageSync(SYNC_FLAG_KEY);
};

module.exports = {
  getLocalOrders,
  saveLocalOrders,
  findLocalOrder,
  upsertLocalOrder,
  updateLocalOrderStatus,
  mergeOrders,
  markSyncPending,
  clearSyncPending,
  hasSyncPending,
};
