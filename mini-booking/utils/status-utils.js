// utils/status-utils.js - 状态文本映射（统一管理，消除重复代码）

const ORDER_STATUS_MAP = {
  'PENDING_SUBMIT': '待提交',
  'PENDING_PAYMENT': '待付款',
  'PAID': '已付款',
  'PENDING_CONFIRM': '待确认',
  'CONFIRMED': '已确认',
  'IN_USE': '使用中',
  'COMPLETED': '已完成',
  'CANCELLED': '已取消',
  'REFUNDED': '已退款'
};

const ROOM_STATUS_MAP = {
  1: '空闲', 2: '已预订', 3: '使用中', 4: '不可订',
  'available': '可预订', 'occupied': '使用中', 'maintenance': '维护中', 'unavailable': '不可订'
};

const STORE_STATUS_MAP = {
  0: '营业中', 1: '休息中'
};

const getOrderStatusText = (status) => ORDER_STATUS_MAP[status] || '未知';
const getRoomStatusText = (status) => ROOM_STATUS_MAP[status] || '未知';
const getStoreStatusText = (status) => STORE_STATUS_MAP[status] || '未知';

// 格式化时间显示 HH:mm
const formatTimeDisplay = (startTime, endTime) => {
  if (!startTime || !endTime) return '';
  const extract = (t) => {
    if (typeof t === 'string') {
      const parts = t.includes('T') ? t.split('T') : t.split(' ');
      return (parts[1] || parts[parts.length - 1]).substring(0, 5);
    }
    return '';
  };
  return `${extract(startTime)} - ${extract(endTime)}`;
};

// 格式化金额显示
const formatAmount = (amount) => {
  const val = parseFloat(amount) || 0;
  return `¥${val.toFixed(2)}`;
};

module.exports = {
  ORDER_STATUS_MAP,
  ROOM_STATUS_MAP,
  getOrderStatusText,
  getRoomStatusText,
  getStoreStatusText,
  formatTimeDisplay,
  formatAmount
};
