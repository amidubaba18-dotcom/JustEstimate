export interface Product {
    id: string
    name: string
    price: number
    unit: string
    category: string
    image_url?: string | null
    created_at: string
}

export interface LineItem {
    id: string
    name: string
    price: number
    qty: number | string
    unit?: string
    category?: string
    image_url?: string | null
    isCustom?: boolean
}

export interface LaborItem {
    id: string
    description: string
    amount: number | string
}

export interface BusinessProfile {
    id: string
    business_name: string
    contact: string
    default_vat: number
}

export interface Estimate {
    id: string
    user_id: string
    client_name: string
    line_items: LineItem[]
    labor_items: LaborItem[]
    items_total: number
    labor_total: number
    grand_total: number
    vat_rate?: number
    vat_amount?: number
    total_due?: number
    created_at: string
}

export interface ExportData {
    id?: string
    date?: string
    businessName?: string
    contact?: string
    clientName: string
    lineItems: LineItem[]
    laborItems: LaborItem[]
    itemsTotal: number
    laborTotal: number
    grandTotal: number
    vatRate?: number
    vatAmount?: number
}

export interface VoiceParsedItem {
    id: string
    name: string
    price: number
    unit: string
    category: string
    qty: number
    isCustom?: boolean
}

export interface VoiceParseResult {
    items: VoiceParsedItem[]
    laborAmount: number
    unmatched: string[]
}