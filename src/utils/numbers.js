/**
 * Number helpers shared across the app.
 */

/**
 * Coerce a value to a finite number.
 * @param {any} value
 * @param {number} fallback
 * @returns {number}
 */
export function toNum(value, fallback = 0) {
    const n = Number(value)
    return Number.isFinite(n) ? n : fallback
}

/**
 * Coerce a value to a non-negative integer quantity.
 * Empty / invalid values become 0 (an empty qty field while typing is treated
 * as 0, matching the row total shown to the user).
 * @param {any} value
 * @returns {number}
 */
export function toQty(value) {
    if (value === '' || value === null || value === undefined) return 0
    const n = Math.floor(Number(value))
    if (!Number.isFinite(n)) return 0
    return n < 0 ? 0 : n
}

/**
 * Keep only digits from a quantity text input.
 * @param {any} value
 * @returns {string}
 */
export function sanitizeQtyInput(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[^0-9]/g, '')
}

/**
 * Coerce a value to a money amount rounded to 2 decimals.
 * @param {any} value
 * @returns {number}
 */
export function toMoney(value) {
    const n = toNum(value, 0)
    return Math.round(n * 100) / 100
}

/**
 * Format a number as GHS currency.
 * @param {number} value
 * @returns {string}
 */
export function money(value) {
    return 'GHS ' + toNum(value, 0).toFixed(2)
}