export function formatAdminDateObject(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

export function formatAdminDateTime(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '--'
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return formatAdminDateObject(date)
}

export function parseMembershipExpiry(expiryText: string, vipExpiryMs?: number | null): Date | null {
  if (typeof vipExpiryMs === 'number' && Number.isFinite(vipExpiryMs) && vipExpiryMs > 0) {
    return new Date(vipExpiryMs)
  }

  const trimmed = String(expiryText || '').trim()
  if (!trimmed || trimmed === '未设置') return null

  const match = trimmed.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/
  )
  if (!match) {
    const parsed = new Date(trimmed)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4] ?? 0)
  const minute = Number(match[5] ?? 0)
  const second = Number(match[6] ?? 0)
  const date = new Date(year, month - 1, day, hour, minute, second)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function computeAdjustedExpiryDate(
  expiryText: string,
  daysToAdd: number | null,
  vipExpiryMs?: number | null,
  now: Date = new Date()
): string {
  if (!daysToAdd || !Number.isFinite(daysToAdd) || daysToAdd === 0) return ''
  const parsedExpiry = parseMembershipExpiry(expiryText, vipExpiryMs)
  const startDate =
    !parsedExpiry || parsedExpiry.getTime() < now.getTime()
      ? new Date(now.getTime())
      : new Date(parsedExpiry.getTime())
  startDate.setDate(startDate.getDate() + Math.trunc(daysToAdd))
  return formatAdminDateObject(startDate)
}

export function formatCandidateMarketCap(value: number): string {
  return Number.isFinite(value)
    ? (value / 100000000).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    : '--'
}

export function formatCandidateClosePrice(value: number): string {
  return Number.isFinite(value)
    ? value.toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    : '--'
}

export function formatCandidateVolume(value: number): string {
  return Number.isFinite(value)
    ? (value / 10000).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    : '--'
}

export function formatCandidateTurnover(value: number): string {
  return Number.isFinite(value)
    ? `${(value * 100).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}%`
    : '--'
}

export function formatCandidateIqr(value: number | null | undefined): string {
  return typeof value === 'number' && Number.isFinite(value)
    ? value.toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
      })
    : '--'
}

export function formatSubscriptionTagClass(key: string): string {
  return `subscription-tag-${String(key || '').replace(/_/g, '-')}`
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  const text = String(value)
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function buildCsvContent(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): string {
  const lines = [headers.map(escapeCsvCell).join(','), ...rows.map(row => row.map(escapeCsvCell).join(','))]
  return `\uFEFF${lines.join('\r\n')}`
}
