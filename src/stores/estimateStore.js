import { create } from 'zustand'

const useEstimateStore = create((set, get) => ({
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
                    i.id === product.id ? { ...i, qty: Number(i.qty) + Number(product.qty || 1) } : i
                )
            }))
        } else {
            set(state => ({
                lineItems: [...state.lineItems, { ...product, qty: product.qty || 1 }]
            }))
        }
    },

    updateQty: (id, qty) => set(state => ({
        lineItems: state.lineItems.map(i => i.id === id ? { ...i, qty } : i)
    })),

    removeItem: (id) => set(state => ({
        lineItems: state.lineItems.filter(i => i.id !== id)
    })),

    // Labor
    updateLabor: (id, amount) => set(state => ({
        laborItems: state.laborItems.map(i => i.id === id ? { ...i, amount } : i)
    })),

    addLaborLine: () => set(state => ({
        laborItems: [
            ...state.laborItems,
            { id: Date.now().toString(), description: 'Labor', amount: '' }
        ]
    })),

    // Clear everything
    clearEstimate: () => set({
        clientName: '',
        lineItems: [],
        laborItems: [{ id: '1', description: 'Installation', amount: '' }],
    }),
    updateItemField: (id, field, value) => set(state => ({
        lineItems: state.lineItems.map(i =>
            i.id === id ? { ...i, [field]: value } : i
        )
    })),
}))

export default useEstimateStore