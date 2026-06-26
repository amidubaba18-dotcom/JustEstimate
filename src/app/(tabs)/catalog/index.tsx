import { Feather } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Alert, FlatList, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { supabase } from '../../../services/supabase'
import useAuthStore from '../../../stores/authStore'
import useEstimateStore from '../../../stores/estimateStore'

const categories = [
    { label: 'All', icon: 'grid', bg: '#F1EFE8', color: '#444441' },
    { label: 'Pipes', icon: 'droplet', bg: '#E6F1FB', color: '#185FA5' },
    { label: 'Valves', icon: 'settings', bg: '#EAF3DE', color: '#3B6D11' },
    { label: 'Fittings', icon: 'link', bg: '#FAEEDA', color: '#854F0B' },
    { label: 'Fixtures', icon: 'home', bg: '#FAECE7', color: '#993C1D' },
]

function CategoryCircle({ item, active, onPress }) {
    return (
        <TouchableOpacity style={styles.categoryItem} onPress={onPress}>
            <View style={[
                styles.categoryCircle,
                { backgroundColor: item.bg },
                active && styles.categoryCircleActive,
            ]}>
                <Feather name={item.icon} size={18} color={item.color} />
            </View>
            <Text style={styles.categoryLabel}>{item.label}</Text>
        </TouchableOpacity>
    )
}

function ProductCard({ item, onAdd }) {
    return (
        <View style={styles.card}>
            <View style={styles.cardTopRow}>
                <View style={styles.imagePlaceholder}>
                    <Feather name="image" size={22} color="#9CA3AF" />
                </View>
            </View>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.unit}>per {item.unit}</Text>
            <View style={styles.cardFooter}>
                <Text style={styles.price}>GHS {item.price}</Text>
                <TouchableOpacity style={styles.addCircle} onPress={() => onAdd(item)}>
                    <Feather name="plus" size={14} color="#F5A623" />
                </TouchableOpacity>
            </View>
        </View>
    )
}

export default function CatalogScreen() {
    const [search, setSearch] = useState('')
    const [activeCategory, setActiveCategory] = useState('All')
    const [productList, setProductList] = useState([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [newProduct, setNewProduct] = useState({
        name: '', price: '', unit: 'piece', category: 'Valves'
    })
    const addItem = useEstimateStore(state => state.addItem)
    const user = useAuthStore(state => state.user)

    useEffect(() => {
        fetchProducts()
    }, [])

    async function fetchProducts() {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) {
            console.log('Error fetching products:', error.message)
        } else {
            setProductList(data)
        }
        setLoading(false)
    }

    async function handleAddProduct() {
        // ✅ Validate name and price
        if (!newProduct.name.trim() || !newProduct.price) {
            Alert.alert('Missing Info', 'Please enter a product name and price.')
            return
        }

        // ✅ Validate user is logged in
        if (!user?.id) {
            Alert.alert('Not Logged In', 'You must be logged in to add products.')
            return
        }

        // ✅ Validate price is a positive number
        const price = Number(newProduct.price)
        if (isNaN(price) || price <= 0) {
            Alert.alert('Invalid Price', 'Please enter a valid positive price.')
            return
        }

        const { data, error } = await supabase
            .from('products')
            .insert([{
                name: newProduct.name.trim(),
                price: price,
                unit: newProduct.unit,
                category: newProduct.category,
                user_id: user.id,
            }])
            .select()

        if (error) {
            console.log('Error adding product:', error.message)
            // ✅ Alert.alert instead of alert()
            Alert.alert('Error', 'Failed to add product. Please try again.')
            return
        }

        setProductList(prev => [data[0], ...prev])
        setNewProduct({ name: '', price: '', unit: 'piece', category: 'Valves' })
        setShowForm(false)
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <Text style={{ padding: 20, color: '#1E3A5F' }}>Loading products...</Text>
            </View>
        )
    }

    function startCatalogSearch() {
        // ✅ Guard: mic only works on web
        if (Platform.OS !== 'web') {
            Alert.alert('Not Available', 'Voice search is only available in the web version for now.')
            return
        }
        if (typeof window === 'undefined' || !window.webkitSpeechRecognition) {
            Alert.alert('Not Supported', 'Voice search only works in Chrome browser.')
            return
        }

        const recognition = new window.webkitSpeechRecognition()
        recognition.lang = 'en-US'
        recognition.continuous = false
        recognition.interimResults = false

        recognition.onresult = (event) => {
            const spokenText = event.results[0][0].transcript
            setSearch(spokenText)
        }

        recognition.onerror = () => {
            Alert.alert('Error', 'Voice recognition failed. Please try again.')
        }

        recognition.start()
    }

    const filtered = productList.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
        const matchesCategory = activeCategory === 'All' || p.category === activeCategory
        return matchesSearch && matchesCategory
    })

    return (
        <View style={styles.container}>
            <FlatList
                data={filtered}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={styles.row}
                contentContainerStyle={styles.list}
                renderItem={({ item }) => (
                    <ProductCard item={item} onAdd={addItem} />
                )}
                ListHeaderComponent={
                    <View>
                        {/* Search bar */}
                        <View style={styles.header}>
                            <View style={styles.searchBarContainer}>
                                <Feather name="search" size={18} color="#9CA3AF" style={styles.searchIcon} />
                                <TextInput
                                    style={styles.searchInput}
                                    placeholder="Search products..."
                                    placeholderTextColor="#9CA3AF"
                                    value={search}
                                    onChangeText={setSearch}
                                    returnKeyType="search"
                                    clearButtonMode="while-editing"
                                />
                                <TouchableOpacity
                                    onPress={startCatalogSearch}
                                    activeOpacity={0.6}
                                    style={styles.micButton}
                                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                                >
                                    <Feather name="mic" size={18} color="#F5A623" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Banner */}
                        <View style={styles.banner}>
                            <View>
                                <Text style={styles.bannerKicker}>For contractors</Text>
                                <Text style={styles.bannerTitle}>Build estimates{'\n'}in seconds</Text>
                                <TouchableOpacity style={styles.bannerButton} onPress={() => setShowForm(true)}>
                                    <Text style={styles.bannerButtonText}>+ Add product</Text>
                                </TouchableOpacity>
                            </View>
                            <Feather name="tool" size={48} color="#FCEBEB" style={{ opacity: 0.6 }} />
                        </View>

                        {/* Categories */}
                        <View style={styles.categorySection}>
                            <Text style={styles.sectionLabel}>Categories</Text>
                            <View style={styles.categoryGrid}>
                                {categories.map(cat => (
                                    <CategoryCircle
                                        key={cat.label}
                                        item={cat}
                                        active={activeCategory === cat.label}
                                        onPress={() => setActiveCategory(activeCategory === cat.label ? 'All' : cat.label)}
                                    />
                                ))}
                            </View>
                        </View>

                        {/* Add product form */}
                        {showForm && (
                            <View style={styles.form}>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Product name"
                                    placeholderTextColor="#6B7280"
                                    value={newProduct.name}
                                    onChangeText={t => setNewProduct(prev => ({ ...prev, name: t }))}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Price (GHS)"
                                    placeholderTextColor="#6B7280"
                                    keyboardType="numeric"
                                    value={newProduct.price}
                                    onChangeText={t => setNewProduct(prev => ({ ...prev, price: t }))}
                                />
                                <View style={styles.formRow}>
                                    <TouchableOpacity style={styles.saveButton} onPress={handleAddProduct}>
                                        <Text style={styles.saveButtonText}>Save Product</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.cancelButton} onPress={() => setShowForm(false)}>
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                        <View style={styles.listHeaderRow}>
                            <Text style={styles.sectionLabel}>All products</Text>
                            <Text style={styles.countLabel}>{filtered.length} items</Text>
                        </View>
                    </View>
                }
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9F9F9' },
    header: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#F9FAFB',
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        paddingHorizontal: 14,
        height: 48,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    searchIcon: {
        marginRight: 10,
    },
    searchInput: {
        flex: 1,
        height: '100%',
        fontSize: 15,
        color: '#1F2937',
        paddingVertical: 0,
    },
    micButton: {
        padding: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    banner: {
        backgroundColor: '#F5A623',
        margin: 16,
        borderRadius: 14,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    bannerKicker: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#412402',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    bannerTitle: { fontSize: 16, fontWeight: 'bold', color: '#412402', lineHeight: 21, marginBottom: 10 },
    bannerButton: {
        backgroundColor: '#1E3A5F',
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 8,
        alignSelf: 'flex-start',
    },
    bannerButtonText: { color: '#F5A623', fontSize: 12, fontWeight: 'bold' },
    categorySection: { paddingHorizontal: 16, marginBottom: 8 },
    sectionLabel: { fontSize: 14, fontWeight: 'bold', color: '#1E3A5F', marginBottom: 10 },
    categoryGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 14,
        elevation: 1,
    },
    categoryItem: { alignItems: 'center', gap: 6, flex: 1 },
    categoryCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryCircleActive: { borderWidth: 2, borderColor: '#F5A623' },
    categoryLabel: { fontSize: 11, color: '#6B7280' },
    form: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 10,
        gap: 10,
        elevation: 2,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        padding: 10,
        fontSize: 15,
        color: '#1E3A5F',
    },
    formRow: { flexDirection: 'row', gap: 10 },
    saveButton: {
        flex: 1,
        backgroundColor: '#1E3A5F',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
    },
    saveButtonText: { color: '#F5A623', fontWeight: 'bold' },
    cancelButton: {
        flex: 1,
        backgroundColor: '#F9F9F9',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    cancelButtonText: { color: '#6B7280' },
    listHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginBottom: 8,
    },
    countLabel: { fontSize: 12, color: '#6B7280' },
    list: { paddingBottom: 16 },
    row: { paddingHorizontal: 16, gap: 10 },
    card: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 10,
        marginBottom: 10,
        elevation: 1,
    },
    imagePlaceholder: {
        width: '100%',
        height: 70,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    productName: { fontSize: 13, fontWeight: 'bold', color: '#1E3A5F' },
    unit: { fontSize: 11, color: '#6B7280', marginTop: 2, marginBottom: 8 },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    price: { fontSize: 13, fontWeight: 'bold', color: '#1E3A5F' },
    addCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#1E3A5F',
        alignItems: 'center',
        justifyContent: 'center',
    },
})