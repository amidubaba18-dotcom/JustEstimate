import AsyncStorage from '@react-native-async-storage/async-storage'

const KEYS = {
    ESTIMATES: 'cached_estimates',
    PRODUCTS: 'cached_products',
    PROFILE: 'cached_profile',
    PENDING_SYNC: 'pending_sync_queue',
}

export const offlineStore = {
    // Save estimates locally
    async cacheEstimates(estimates) {
        await AsyncStorage.setItem(KEYS.ESTIMATES, JSON.stringify(estimates))
    },

    async getCachedEstimates() {
        const data = await AsyncStorage.getItem(KEYS.ESTIMATES)
        return data ? JSON.parse(data) : []
    },

    // Save products locally
    async cacheProducts(products) {
        await AsyncStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products))
    },

    async getCachedProducts() {
        const data = await AsyncStorage.getItem(KEYS.PRODUCTS)
        return data ? JSON.parse(data) : []
    },

    // Queue for sync when back online
    async queueForSync(action) {
        const queue = await this.getSyncQueue()
        queue.push({ ...action, timestamp: Date.now() })
        await AsyncStorage.setItem(KEYS.PENDING_SYNC, JSON.stringify(queue))
    },

    async getSyncQueue() {
        const data = await AsyncStorage.getItem(KEYS.PENDING_SYNC)
        return data ? JSON.parse(data) : []
    },

    async clearSyncQueue() {
        await AsyncStorage.removeItem(KEYS.PENDING_SYNC)
    },

    // Check connectivity
    async isOnline() {
        // Use NetInfo or simple fetch ping
        try {
            const response = await fetch('https://www.google.com/favicon.ico', { method: 'HEAD', mode: 'no-cors' })
            return true
        } catch {
            return false
        }
    }
}