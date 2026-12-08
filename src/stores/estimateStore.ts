import { create } from 'zustand'
import type { LaborItem, LineItem } from '../types'
import { sanitizeQtyInput, toQty } from '../utils/numbers'

interface EstimateStoreState {
    clientName: string
    lineItems: LineItem[]
    laborItems: LaborItem[]

    setClientName: (name: string) => void
    addItem: (product: LineItem) => void
    updateQty: (id: string, qty: string) => void
    removeItem: (id: string) => void
    updateItemField: (id: string, field: keyof LineItem, value: string | number) => void

    updateLabor: (id: string, amount: string) => void
    updateLaborField: (id: string, field: keyof LaborItem, value: string) => void
    addLaborLine: () => void
    removeLabor: (id: string) => void

    clearEstimate: () => void
}

const useEstimateStore = create<EstimateStoreState>()((set, get) => ({
    // State
    clientName: '',
    lineItems: [],
    laborItems: [{ id: '1', description: 'Installation', amount: '' }],

    // Client
    setClientName: (name) => set({ clientName: name }),

    // Line Items
    addItem: (product) => {
        const existing = get().lineItems.find(i => i.id === product.id)
        if (existing) {
            set(state => ({
                lineItems: state.lineItems.map(i =>
                    i.id === product.id
                        ? { ...i, qty: String(toQty(i.qty) + Math.max(1, toQty(product.qty))) }
                        : i
                )
            }))
        } else {
            set(state => ({
                lineItems: [...state.lineItems, {
                    ...product,
                    qty: String(Math.max(1, toQty(product.qty) || 1)),
                }]
            }))
        }
    },

    updateQty: (id, qty) => set(state => ({
        lineItems: state.lineItems.map(i => i.id === id ? { ...i, qty: sanitizeQtyInput(qty) } : i)
    })),

    removeItem: (id) => set(state => ({
        lineItems: state.lineItems.filter(i => i.id !== id)
    })),

    updateItemField: (id, field, value) => set(state => ({
        lineItems: state.lineItems.map(i =>
            i.id === id ? { ...i, [field]: value } : i
        )
    })),

    // Labor
    updateLabor: (id, amount) => set(state => ({
        laborItems: state.laborItems.map(i => i.id === id ? { ...i, amount } : i)
    })),

    updateLaborField: (id, field, value) => set(state => ({
        laborItems: state.laborItems.map(i =>
            i.id === id ? { ...i, [field]: value } : i
        )
    })),

    addLaborLine: () => set(state => ({
        laborItems: [
            ...state.laborItems,
            { id: Date.now().toString(), description: 'Labor', amount: '' }
        ]
    })),

    removeLabor: (id) => set(state => ({
        laborItems: state.laborItems.filter(i => i.id !== id)
    })),

    // Clear everything
    clearEstimate: () => set({
        clientName: '',
        lineItems: [],
        laborItems: [{ id: '1', description: 'Installation', amount: '' }],
    }),
}))

export default useEstimateStore