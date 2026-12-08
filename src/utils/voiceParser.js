const numberWords = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000,
}

const LABOR_KEYWORDS = ['labor', 'labour', 'work', 'charge', 'installation', 'install', 'fitting']

function resolveNumberWords(tokens) {
  const clean = tokens
    .map(t => t.toLowerCase())
    .filter(t => t !== 'and' && t !== 'plus')
  if (clean.length === 0) return null

  const hasScale = clean.some(t => t === 'hundred' || t === 'thousand')

  if (hasScale) {
    let total = 0
    let current = 0
    for (const t of clean) {
      const v = numberWords[t]
      if (v === undefined) return null
      if (t === 'hundred' || t === 'thousand') {
        if (current === 0) current = 1
        current *= v
        total += current
        current = 0
      } else {
        if (current > 0) return null
        current = v
      }
    }
    return total + current
  }

  if (clean.length === 1) {
    const direct = parseInt(clean[0], 10)
    if (!isNaN(direct) && isFinite(direct)) return direct
    const v = numberWords[clean[0]]
    return v === undefined ? null : v
  }

  if (clean.length === 2) {
    const a = numberWords[clean[0]]
    const b = numberWords[clean[1]]
    if (a !== undefined && b !== undefined) {
      if (a % 10 === 0 && a > 0 && b > 0 && b < 10) return a + b
    }
    return null
  }

  return null
}

function tryParseNumber(words) {
  const limit = Math.min(words.length, 4)
  for (let len = limit; len >= 1; len--) {
    const value = resolveNumberWords(words.slice(0, len))
    if (value !== null && value > 0) {
      return { value, length: len }
    }
  }
  return null
}

function findCatalogMatch(spokenName, products) {
  const spoken = spokenName.toLowerCase().trim().replace(/[.,]$/, '')
  if (!spoken) return null

  const exact = products.find(p => p.name.toLowerCase() === spoken)
  if (exact) return exact

  const plural = products.find(p => p.name.toLowerCase() === spoken + 's')
  if (plural) return plural

  const singular = products.find(p => p.name.toLowerCase() + 's' === spoken)
  if (singular) return singular

  return null
}

let idCounter = 0

function makeItemId(base) {
  idCounter += 1
  return `${base}_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 7)}`
}

function extractPriceHint(name) {
  const match = name.match(/\s(?:at|@)\s+([a-z0-9]+(?:\s+(?:and\s+)?[a-z0-9]+)?)\s*$/i)
  if (!match) return { cleanName: name, price: null }
  const tokens = match[1].split(/\s+/).filter(t => t !== 'and')
  const resolved = resolveNumberWords(tokens)
  const price = resolved !== null ? resolved : NaN
  const cleanName = name.slice(0, match.index).trim()
  if (!price || isNaN(price) || price <= 0) return { cleanName: name, price: null }
  return { cleanName, price }
}

/**
 * @typedef {import('../types').LineItem} LineItem
 * @typedef {import('../types').Product} Product
 */

/**
 * Parse a voice transcript into line items and a labor amount.
 * @param {string} transcript
 * @param {Product[]} products
 * @returns {{ items: LineItem[], laborAmount: number, unmatched: string[] }}
 */
export function parseVoiceEstimate(transcript, products) {
  /** @type {{ items: LineItem[], laborAmount: number, unmatched: string[] }} */
  const result = {
    items: [],
    laborAmount: 0,
    unmatched: [],
  }

  const phrases = transcript
    .toLowerCase()
    .replace(/ and /g, ',')
    .split(/[,;]/)
    .map(p => p.trim())
    .filter(Boolean)

  for (const phrase of phrases) {
    const words = phrase.split(/\s+/).filter(Boolean)

    // Labor mentions: "labor fifty", "labor cost two hundred", "work 300"
    const laborHead = words.find(w => LABOR_KEYWORDS.includes(w))
    const laborIndex = words.indexOf(laborHead)
    if (laborIndex !== -1) {
      const remainder = words.slice(laborIndex + 1)
      const parsed = tryParseNumber(remainder)
      const digits = remainder.length > 0 ? Number(remainder[remainder.length - 1]) : NaN
      if (parsed) {
        result.laborAmount += parsed.value
        continue
      }
      if (!isNaN(digits) && digits > 0) {
        result.laborAmount += Number(remainder[remainder.length - 1])
        continue
      }
      // Keyword present but no amount follows — let it fall through as unmatched
      if (laborIndex === 0) {
        result.unmatched.push(phrase)
        continue
      }
    }

    const parsed = tryParseNumber(words)
    let qty = null
    let nameWords = words

    if (parsed) {
      qty = parsed.value
      nameWords = words.slice(parsed.length)
    }

    let name = nameWords.join(' ').trim()
    const { cleanName, price } = extractPriceHint(name)
    name = cleanName

    if (!name) {
      result.unmatched.push(phrase)
      continue
    }

    const matchName = name.replace(/s$/, '')
    const catalogMatch = findCatalogMatch(matchName, products)

    if (qty !== null && qty > 0) {
      const displayName = name.charAt(0).toUpperCase() + name.slice(1)

      if (catalogMatch) {
        result.items.push({
          ...catalogMatch,
          qty,
          price: price !== null ? price : catalogMatch.price,
          id: makeItemId(catalogMatch.id),
        })
      } else {
        result.items.push({
          id: makeItemId('custom'),
          name: displayName,
          price: price !== null ? price : 0,
          unit: 'unit',
          category: 'Custom',
          qty,
          isCustom: true,
        })
        result.unmatched.push(displayName)
      }
      continue
    }

    if (catalogMatch && price !== null && price > 0) {
      result.items.push({
        ...catalogMatch,
        qty: 1,
        price,
        id: makeItemId(catalogMatch.id),
      })
      continue
    }

    result.unmatched.push(phrase)
  }

  result.unmatched = [...new Set(result.unmatched)]

  return result
}