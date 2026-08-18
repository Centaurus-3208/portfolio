// 数字与涨跌配色格式化
export function pct(x, digits = 2) {
  return `${(x * 100).toFixed(digits)}%`
}

export function signedPct(x, digits = 2) {
  const sign = x > 0 ? '+' : ''
  return `${sign}${(x * 100).toFixed(digits)}%`
}

export function num(x, digits = 2) {
  return x.toFixed(digits)
}

// 涨跌方向：up=红、down=绿、flat=平（中国习惯红涨绿跌）
export function dir(x) {
  if (x > 0) return 'up'
  if (x < 0) return 'down'
  return 'flat'
}

export function amount(x) {
  return `${x.toFixed(1)}亿`
}

export function scale(x) {
  return `${x.toLocaleString()}亿`
}
