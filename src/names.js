// Keep plain Unicode in the simulation. Escape it only at HTML boundaries.
export const nameLimit = 48
export function campName(value) {
  if (typeof value !== 'string' || value.length > nameLimit) throw Error('Invalid camp name')
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim()
    .replace(/\s+/gu, ' ')
    .normalize('NFC')
}
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export function html(value) {
  return String(value).replace(/[&<>"']/g, (c) => entities[c])
}
