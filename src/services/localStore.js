import AsyncStorage from '@react-native-async-storage/async-storage'
import { DEFAULT_PRODUCTS } from '../constants/defaultProducts'

const KEYS = {
    DEVICE_ID: '@estimatepro:device_id',
    ESTIMATES: '@estimatepro:estimates',
    PRODUCTS: '@estimatepro:products',
    PROFILE: '@estimatepro:profile',
}

function makeId(prefix) {
    return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export async function getDeviceId() {
    try {
        let id = await AsyncStorage.getItem(KEYS.DEVICE_ID)
        if (!id) {
            id = makeId('dev')
            await AsyncStorage.setItem(KEYS.DEVICE_ID, id)
        }
        return id
    } catch (error) {
        console.error('Failed to read device id:', error)
        return makeId('dev')
    }
}

async function read(key, fallback) {
    try {
        const raw = await AsyncStorage.getItem(key)
        return raw ? JSON.parse(raw) : fallback
    } catch (error) {
        console.error(`Failed to read ${key}:`, error)
        return fallback
    }
}

async function write(key, value) {
    await AsyncStorage.setItem(key, JSON.stringify(value))
}

// ── Estimates ──

export async function getEstimates() {
    const list = await read(KEYS.ESTIMATES, [])
    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function addEstimate(payload, deviceId) {
    const estimates = await getEstimates()
    const record = {
        ...payload,
        id: makeId('est'),
        user_id: deviceId,
        created_at: new Date().toISOString(),
    }
    await write(KEYS.ESTIMATES, [record, ...estimates])
    return record
}

export async function updateEstimate(id, payload) {
    const estimates = await getEstimates()
    const next = estimates.map(e => (e.id === id ? { ...e, ...payload } : e))
    await write(KEYS.ESTIMATES, next)
    return next.find(e => e.id === id) || null
}

export async function deleteEstimate(id) {
    const estimates = await getEstimates()
    await write(KEYS.ESTIMATES, estimates.filter(e => e.id !== id))
}

export async function deleteAllEstimates() {
    await write(KEYS.ESTIMATES, [])
}

// ── Products ──

function buildSeedProducts() {
    return DEFAULT_PRODUCTS.map((item, i) => ({
        ...item,
        id: makeId('prd'),
        created_at: new Date(Date.now() - (DEFAULT_PRODUCTS.length - i) * 1000).toISOString(),
    }))
}

export async function getProducts() {
    // First run: no products key yet -> seed the default catalog once.
    try {
        const raw = await AsyncStorage.getItem(KEYS.PRODUCTS)
        if (raw === null) {
            const seeded = buildSeedProducts()
            await AsyncStorage.setItem(KEYS.PRODUCTS, JSON.stringify(seeded))
            return seeded
        }
    } catch (error) {
        console.error('Failed to seed default products:', error)
    }

    const list = await read(KEYS.PRODUCTS, [])
    return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function addProduct(payload) {
    const products = await getProducts()
    const record = {
        ...payload,
        id: makeId('prd'),
        created_at: new Date().toISOString(),
    }
    await write(KEYS.PRODUCTS, [record, ...products])
    return record
}

export async function updateProduct(id, payload) {
    const products = await getProducts()
    const next = products.map(p => (p.id === id ? { ...p, ...payload } : p))
    await write(KEYS.PRODUCTS, next)
    return next.find(p => p.id === id) || null
}

export async function deleteProduct(id) {
    const products = await getProducts()
    await write(KEYS.PRODUCTS, products.filter(p => p.id !== id))
}

export async function restoreDefaultCatalog() {
    const seeded = buildSeedProducts()
    await write(KEYS.PRODUCTS, seeded)
    return seeded
}

// ── Business profile ──

export async function getProfile() {
    const profile = await read(KEYS.PROFILE, null)
    if (profile) return profile
    return { id: makeId('pro'), business_name: '', contact: '', default_vat: '' }
}

export async function saveProfile(payload) {
    const existing = await read(KEYS.PROFILE, null)
    if (existing) {
        const updated = { ...existing, ...payload }
        await write(KEYS.PROFILE, updated)
        return updated
    }
    const created = { ...payload, id: makeId('pro') }
    await write(KEYS.PROFILE, created)
    return created
}