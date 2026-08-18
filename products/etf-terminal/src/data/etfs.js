// ETF 宇宙：24 只真实中国 ETF 的静态元数据。
// 说明：
//   trackKey —— 跟踪的指数曲线 key（见 series.js 的 ASSETS），用于生成行情 + 计算跟踪误差
//   beta     —— 相对跟踪指数的贝塔（合成净值时用）
//   idio     —— 特质波动率（年化，小数），决定跟踪误差大小
//   basePrice—— 序列起点净值（约 3 年前），终点净值由行情推导
//   scale    —— 基金规模（亿元）
//   fee      —— 综合费率（管理费+托管费，%）
//   turnoverRate —— 换手率（%）
//   premium  —— 折溢价（%）
//   amount   —— 最新成交额（亿元）
export const etfs = [
  { code: '510300', name: '沪深300ETF', trackKey: 'hs300', trackingIndex: '沪深300', beta: 1.0, idio: 0.008, basePrice: 3.08, scale: 1568, fee: 0.50, turnoverRate: 8.4, premium: 0.04, amount: 23.4 },
  { code: '159919', name: '沪深300ETF', trackKey: 'hs300', trackingIndex: '沪深300', beta: 1.0, idio: 0.008, basePrice: 2.85, scale: 268, fee: 0.50, turnoverRate: 6.1, premium: -0.02, amount: 17.2 },
  { code: '510500', name: '中证500ETF', trackKey: 'zz500', trackingIndex: '中证500', beta: 1.0, idio: 0.009, basePrice: 4.62, scale: 488, fee: 0.50, turnoverRate: 7.8, premium: 0.06, amount: 21.8 },
  { code: '159922', name: '中证500ETF', trackKey: 'zz500', trackingIndex: '中证500', beta: 1.0, idio: 0.009, basePrice: 4.51, scale: 182, fee: 0.50, turnoverRate: 5.4, premium: 0.01, amount: 9.6 },
  { code: '510050', name: '上证50ETF', trackKey: 'sz50', trackingIndex: '上证50', beta: 1.0, idio: 0.008, basePrice: 2.31, scale: 628, fee: 0.50, turnoverRate: 5.6, premium: 0.03, amount: 14.2 },
  { code: '159915', name: '创业板ETF', trackKey: 'cyb', trackingIndex: '创业板指', beta: 1.0, idio: 0.012, basePrice: 1.62, scale: 426, fee: 0.50, turnoverRate: 9.2, premium: 0.08, amount: 28.6 },
  { code: '159949', name: '创业板50ETF', trackKey: 'cyb', trackingIndex: '创业板50', beta: 1.05, idio: 0.013, basePrice: 0.74, scale: 218, fee: 0.50, turnoverRate: 8.1, premium: 0.05, amount: 12.4 },
  { code: '588000', name: '科创50ETF', trackKey: 'kc50', trackingIndex: '科创50', beta: 1.0, idio: 0.015, basePrice: 0.72, scale: 985, fee: 0.50, turnoverRate: 11.4, premium: 0.12, amount: 32.8 },
  { code: '512100', name: '中证1000ETF', trackKey: 'zz1000', trackingIndex: '中证1000', beta: 1.0, idio: 0.011, basePrice: 1.71, scale: 298, fee: 0.50, turnoverRate: 7.6, premium: 0.03, amount: 18.4 },
  { code: '513100', name: '纳指ETF', trackKey: 'nasdaq', trackingIndex: '纳斯达克100', beta: 1.0, idio: 0.014, basePrice: 1.12, scale: 364, fee: 0.80, turnoverRate: 5.9, premium: 0.18, amount: 15.6 },
  { code: '513500', name: '标普500ETF', trackKey: 'sp500', trackingIndex: '标普500', beta: 1.0, idio: 0.012, basePrice: 1.31, scale: 186, fee: 0.60, turnoverRate: 4.8, premium: 0.11, amount: 8.9 },
  { code: '518880', name: '黄金ETF', trackKey: 'gold', trackingIndex: '黄金现货', beta: 1.0, idio: 0.006, basePrice: 3.74, scale: 298, fee: 0.50, turnoverRate: 6.4, premium: 0.02, amount: 11.3 },
  { code: '512880', name: '证券ETF', trackKey: 'sec', trackingIndex: '证券公司', beta: 1.0, idio: 0.013, basePrice: 0.81, scale: 258, fee: 0.50, turnoverRate: 10.6, premium: 0.09, amount: 22.7 },
  { code: '512690', name: '酒ETF', trackKey: 'liquor', trackingIndex: '中证酒', beta: 1.05, idio: 0.014, basePrice: 0.54, scale: 136, fee: 0.50, turnoverRate: 8.9, premium: 0.07, amount: 9.8 },
  { code: '512010', name: '医药ETF', trackKey: 'pharma', trackingIndex: '中证医药', beta: 1.0, idio: 0.012, basePrice: 0.35, scale: 142, fee: 0.50, turnoverRate: 7.2, premium: -0.04, amount: 8.2 },
  { code: '512170', name: '医疗ETF', trackKey: 'pharma', trackingIndex: '中证医疗', beta: 1.1, idio: 0.014, basePrice: 0.31, scale: 312, fee: 0.50, turnoverRate: 8.8, premium: 0.05, amount: 19.3 },
  { code: '512800', name: '银行ETF', trackKey: 'bank', trackingIndex: '中证银行', beta: 1.0, idio: 0.009, basePrice: 1.05, scale: 118, fee: 0.50, turnoverRate: 5.1, premium: 0.01, amount: 7.4 },
  { code: '512480', name: '半导体ETF', trackKey: 'semi', trackingIndex: '半导体指数', beta: 1.0, idio: 0.015, basePrice: 0.86, scale: 288, fee: 0.50, turnoverRate: 12.6, premium: 0.15, amount: 26.5 },
  { code: '512760', name: '芯片ETF', trackKey: 'semi', trackingIndex: '中华半导体芯片', beta: 1.1, idio: 0.016, basePrice: 1.04, scale: 218, fee: 0.50, turnoverRate: 11.2, premium: 0.10, amount: 20.1 },
  { code: '515790', name: '光伏ETF', trackKey: 'pv', trackingIndex: '光伏产业', beta: 1.0, idio: 0.015, basePrice: 0.49, scale: 148, fee: 0.50, turnoverRate: 9.8, premium: -0.06, amount: 10.7 },
  { code: '515030', name: '新能源车ETF', trackKey: 'nev', trackingIndex: '新能源汽车', beta: 1.0, idio: 0.014, basePrice: 0.69, scale: 118, fee: 0.50, turnoverRate: 10.2, premium: -0.03, amount: 9.2 },
  { code: '515880', name: '通信ETF', trackKey: 'comm', trackingIndex: '通信设备', beta: 1.0, idio: 0.012, basePrice: 0.86, scale: 86, fee: 0.50, turnoverRate: 8.4, premium: 0.04, amount: 6.8 },
  { code: '513050', name: '中概互联ETF', trackKey: 'cnint', trackingIndex: '中概互联网50', beta: 1.0, idio: 0.016, basePrice: 0.96, scale: 332, fee: 0.60, turnoverRate: 7.9, premium: 0.22, amount: 13.5 },
  { code: '513090', name: '港股通互联网ETF', trackKey: 'hkint', trackingIndex: '港股通互联网', beta: 1.0, idio: 0.015, basePrice: 0.53, scale: 172, fee: 0.60, turnoverRate: 9.4, premium: 0.14, amount: 11.6 },
]
