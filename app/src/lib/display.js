// How numbers and dates read on screen.
import { r2 } from './match.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// "2026-11-15" → "15 Nov 2026"
export function formatDate(key) {
  if (!key) return ''
  const [y, m, d] = key.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

// Signed change with a real minus: +0.04, −0.03, 0.00
export function signed(n) {
  const v = r2(n)
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`
}

export const level = (n) => (n === null || n === undefined ? '' : r2(n).toFixed(2))
export const percent = (fraction) => `${Math.round(fraction * 100)}%`
export const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '')

// "partner 3×, opponent 1×"; zeros left out.
export function countsText({ partner = 0, opponent = 0 }) {
  const parts = []
  if (partner) parts.push(`partner ${partner}×`)
  if (opponent) parts.push(`opponent ${opponent}×`)
  return parts.join(', ') || 'no matches yet'
}

// Per-match level change, to 3 decimals: +0.003, −0.006
export function signed3(n) {
  const v = Math.round(n * 1000) / 1000 || 0
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(3)}`
}

export const matchesText = (n) => `${n} match${n === 1 ? '' : 'es'}`
