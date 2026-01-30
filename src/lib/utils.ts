import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return 'N/A'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatPercent(value: number | null | undefined, decimals = 0): string {
  if (value == null) return 'N/A'
  return `${(value * 100).toFixed(decimals)}%`
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null) return 'N/A'
  return new Intl.NumberFormat('en-US').format(value)
}

export function getClimateEmoji(tag: string | null | undefined): string {
  switch (tag) {
    case 'warm': return '☀️'
    case 'mild': return '🌤️'
    case 'cold': return '❄️'
    default: return '🌡️'
  }
}

export function getClimateLabel(tag: string | null | undefined): string {
  switch (tag) {
    case 'warm': return 'Warm'
    case 'mild': return 'Mild'
    case 'cold': return 'Cold'
    default: return 'Unknown'
  }
}

export function getSizeCategory(size: number | null | undefined): string {
  if (size == null) return 'unknown'
  if (size < 5000) return 'small'
  if (size < 15000) return 'medium'
  return 'large'
}

export function getSizeLabel(size: number | null | undefined): string {
  if (size == null) return 'Unknown'
  if (size < 5000) return 'Small'
  if (size < 15000) return 'Medium'
  return 'Large'
}

export function getAcceptanceCategory(rate: number | null | undefined): 'reach' | 'match' | 'safety' | null {
  if (rate == null) return null
  if (rate < 0.2) return 'reach'
  if (rate < 0.5) return 'match'
  return 'safety'
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

export function debounce<T extends (...args: Parameters<T>) => ReturnType<T>>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

export function getRegion(state: string): string {
  const regions: Record<string, string[]> = {
    'Northeast': ['CT', 'ME', 'MA', 'NH', 'NJ', 'NY', 'PA', 'RI', 'VT'],
    'Southeast': ['AL', 'AR', 'DE', 'FL', 'GA', 'KY', 'LA', 'MD', 'MS', 'NC', 'SC', 'TN', 'VA', 'WV', 'DC'],
    'Midwest': ['IL', 'IN', 'IA', 'KS', 'MI', 'MN', 'MO', 'NE', 'ND', 'OH', 'SD', 'WI'],
    'Southwest': ['AZ', 'NM', 'OK', 'TX'],
    'West': ['AK', 'CA', 'CO', 'HI', 'ID', 'MT', 'NV', 'OR', 'UT', 'WA', 'WY'],
  }
  
  for (const [region, states] of Object.entries(regions)) {
    if (states.includes(state)) return region
  }
  return 'Unknown'
}

export function getClimateFromTemp(avgTemp: number | null | undefined): string {
  if (avgTemp == null) return 'unknown'
  if (avgTemp >= 65) return 'warm'
  if (avgTemp >= 50) return 'mild'
  return 'cold'
}

export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
