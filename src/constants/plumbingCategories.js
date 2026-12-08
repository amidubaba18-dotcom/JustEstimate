export const PLUMBING_CATEGORIES = [
    { label: 'All', icon: 'all', bg: '#F1EFE8', color: '#444441' },
    { label: 'Pipes & Tubing', icon: 'pipe', bg: '#E6F1FB', color: '#185FA5' },
    { label: 'Fittings', icon: 'fitting', bg: '#FAEEDA', color: '#854F0B' },
    { label: 'Valves & Taps', icon: 'valve', bg: '#EAF3DE', color: '#3B6D11' },
    { label: 'Fixtures', icon: 'fixture', bg: '#FAECE7', color: '#993C1D' },
    { label: 'Pumps & Heaters', icon: 'pump', bg: '#FCE7F3', color: '#9D174D' },
    { label: 'Drainage', icon: 'drainage', bg: '#EDE9FE', color: '#5B21B6' },
    { label: 'Tools & Supplies', icon: 'tools', bg: '#ECFDF5', color: '#047857' },
]

/** Legacy category labels stored in older product rows */
export const CATEGORY_ALIASES = {
    'Pipes & Tubing': ['Pipes', 'Pipes & Tubing'],
    'Valves & Taps': ['Valves', 'Valves & Taps'],
    Fittings: ['Fittings'],
    Fixtures: ['Fixtures'],
    'Pumps & Heaters': ['Pumps & Heaters'],
    Drainage: ['Drainage'],
    'Tools & Supplies': ['Tools & Supplies', 'Tools'],
}

export const PRODUCT_UNITS = ['piece', 'length', 'roll', 'bag', 'litre', 'kg', 'box', 'set']

export const DEFAULT_CATEGORY = 'Pipes & Tubing'

export function matchesCategory(productCategory, activeCategory) {
    if (activeCategory === 'All') return true
    const aliases = CATEGORY_ALIASES[activeCategory]
    if (aliases) return aliases.includes(productCategory)
    return productCategory === activeCategory
}
