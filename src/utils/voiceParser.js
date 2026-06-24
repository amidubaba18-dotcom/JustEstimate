const numberWords = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  hundred: 100, thousand: 1000,
}

function wordToNumber(word) {
  const lower = word.toLowerCase().trim()
  if (numberWords[lower] !== undefined) return numberWords[lower]
  const num = parseInt(word)
  return isNaN(num) ? null : num
}

function findCatalogMatch(spokenName, products) {
  const spoken = spokenName.toLowerCase().trim()
  if (!spoken) return null

  // Exact match first
  const exact = products.find(p => p.name.toLowerCase() === spoken)
  if (exact) return exact

  // Plural match: "sink" matches "sinks" in catalog
  const plural = products.find(p => p.name.toLowerCase() === spoken + 's')
  if (plural) return plural

  // Singular match: "sinks" spoken matches "sink" in catalog
  const singular = products.find(p => p.name.toLowerCase() + 's' === spoken)
  if (singular) return singular

  return null
}

export function parseVoiceEstimate(transcript, products) {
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
    // Labor mentions: "labor 500", "labor cost 200", "work 300"
    const laborMatch = phrase.match(/(?:labou?r|work|charge).*?(\d+)/)
    if (laborMatch) {
      result.laborAmount += Number(laborMatch[1])
      continue
    }

    const words = phrase.split(/\s+/)
    const qtyWord = words[0]
    const qty = wordToNumber(qtyWord)

    if (qty !== null && qty > 0) {
      let productName = words.slice(1).join(' ').trim()
      // Remove trailing 's' for matching but keep original for display
      const matchName = productName.replace(/s$/, '')

      const catalogMatch = findCatalogMatch(matchName, products)

      if (catalogMatch) {
        result.items.push({
          ...catalogMatch,
          qty,
          id: catalogMatch.id + '_' + Date.now(),
        })
      } else if (productName.length > 0) {
        // Not in catalog — add as custom
        const displayName = productName.charAt(0).toUpperCase() + productName.slice(1)
        result.items.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: displayName,
          price: 0,
          unit: 'piece',
          category: 'Custom',
          qty,
          isCustom: true,
        })
        result.unmatched.push(displayName)
      }
    } else if (phrase.length > 0 && !phrase.match(/(?:labou?r|work|charge)/)) {
      // Couldn't parse quantity — track as unmatched
      result.unmatched.push(phrase)
    }
  }

  return result
}