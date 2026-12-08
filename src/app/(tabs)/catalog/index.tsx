import { Feather } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { CategoryIcon, type CategoryIconName } from '../../../components/plumbing-category-icons'
import { ScreenHeader } from '../../../components/screen-header'
import { DEFAULT_CATEGORY, matchesCategory, PLUMBING_CATEGORIES, PRODUCT_UNITS } from '../../../constants/plumbingCategories'
import { addProduct, deleteProduct, getProducts, updateProduct } from '../../../services/localStore'
import useEstimateStore from '../../../stores/estimateStore'
import type { Product } from '../../../types'
import { pickProductImage } from '../../../utils/productImages'
import { isSpeechRecognitionAvailable, requestSpeechPermission, startSpeechRecognition } from '../../../utils/speech'

type CategoryItem = {
    label: string
    icon: CategoryIconName
    bg: string
    color: string
}

type CategoryCircleProps = {
    item: CategoryItem
    active: boolean
    onPress: () => void
}

function CategoryCircle({ item, active, onPress }: CategoryCircleProps) {
    return (
        <TouchableOpacity style={styles.categoryItem} onPress={onPress}>
            <View style={[
                styles.categoryCircle,
                { backgroundColor: item.bg },
                active && styles.categoryCircleActive,
            ]}>
                <CategoryIcon icon={item.icon} size={20} color={item.color} />
            </View>
            <Text style={styles.categoryLabel} numberOfLines={2}>{item.label}</Text>
        </TouchableOpacity>
    )
}

type ProductCardProps = {
    item: Product
    onAdd: (item: Product) => void
    onLongPress?: (item: Product) => void
}

function ProductCard({ item, onAdd, onLongPress }: ProductCardProps) {
    return (
        <TouchableOpacity
            style={styles.card}
            onPress={() => onAdd(item)}
            onLongPress={() => onLongPress?.(item)}
            delayLongPress={500}
            activeOpacity={0.7}
        >
            {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.productImage} contentFit="cover" />
            ) : (
                <View style={styles.imagePlaceholder}>
                    <Feather name="image" size={22} color="#9CA3AF" />
                </View>
            )}
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.unit}>per {item.unit}</Text>
            <View style={styles.cardFooter}>
                <Text style={styles.price}>GHS {Number(item.price).toFixed(2)}</Text>
                <TouchableOpacity
                    style={styles.addCircle}
                    onPress={() => onAdd(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Feather name="plus" size={14} color="#F5A623" />
                </TouchableOpacity>
            </View>
        </TouchableOpacity>
    )
}

type ProductForm = {
    name: string
    price: string
    unit: string
    category: string
    imageUri: string | null
}

const EMPTY_FORM: ProductForm = {
    name: '',
    price: '',
    unit: 'piece',
    category: DEFAULT_CATEGORY,
    imageUri: null,
}

export default function CatalogScreen() {
    const [search, setSearch] = useState('')
    const [activeCategory, setActiveCategory] = useState('All')
    const [productList, setProductList] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [saving, setSaving] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [newProduct, setNewProduct] = useState<ProductForm>(EMPTY_FORM)
    const addItem = useEstimateStore(state => state.addItem)

    useEffect(() => {
        let mounted = true
        getProducts().then(products => {
            if (!mounted) return
            setProductList(products)
            setLoading(false)
        }).catch(() => {
            if (mounted) setLoading(false)
        })
        return () => { mounted = false }
    }, [])

    async function handlePickImage() {
        const result = await pickProductImage()
        if (result.error) {
            Alert.alert('Permission Needed', result.error)
            return
        }
        if (result.uri) {
            setNewProduct(prev => ({ ...prev, imageUri: result.uri }))
        }
    }

    function openAddForm() {
        setEditingId(null)
        setNewProduct(EMPTY_FORM)
        setShowForm(true)
    }

    function openEditForm(product: Product) {
        setEditingId(product.id)
        setNewProduct({
            name: product.name,
            price: String(product.price),
            unit: product.unit,
            category: product.category,
            imageUri: product.image_url ?? null,
        })
        setShowForm(true)
    }

    function closeForm() {
        setShowForm(false)
        setEditingId(null)
        setNewProduct(EMPTY_FORM)
    }

    async function handleSaveProduct() {
        if (!newProduct.name.trim() || !newProduct.price) {
            Alert.alert('Missing Info', 'Please enter a product name and price.')
            return
        }

        const price = Number(newProduct.price)
        if (isNaN(price) || price <= 0) {
            Alert.alert('Invalid Price', 'Please enter a valid positive price.')
            return
        }

        setSaving(true)

        const payload: Partial<Product> = {
            name: newProduct.name.trim(),
            price,
            unit: newProduct.unit,
            category: newProduct.category,
        }
        if (newProduct.imageUri) {
            payload.image_url = newProduct.imageUri
        } else if (editingId) {
            payload.image_url = null
        }

        try {
            if (editingId) {
                await updateProduct(editingId, payload)
                setProductList(prev => prev.map(p => p.id === editingId ? { ...p, ...payload } : p))
                Alert.alert('Updated', `${newProduct.name.trim()} updated.`)
            } else {
                const record = await addProduct(payload)
                setProductList(prev => [record, ...prev])
                Alert.alert('Added', `${newProduct.name.trim()} added to catalog.`)
            }
            closeForm()
        } catch (e) {
            console.error('Failed to save product', e)
            Alert.alert('Error', 'Could not save the product. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    function handleProductLongPress(item: Product) {
        Alert.alert(
            item.name,
            'GHS ' + Number(item.price).toFixed(2) + ' per ' + item.unit,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Edit', onPress: () => openEditForm(item) },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => handleDeleteProduct(item),
                },
            ],
        )
    }

    function handleDeleteProduct(item: Product) {
        Alert.alert(
            'Delete Product',
            `Remove ${item.name} from your catalog?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteProduct(item.id)
                        setProductList(prev => prev.filter(p => p.id !== item.id))
                    }
                }
            ]
        )
    }

    async function startCatalogSearch() {
        if (!isSpeechRecognitionAvailable()) {
            Alert.alert('Not Available', 'Voice search works on Android and iOS devices.')
            return
        }
        const granted = await requestSpeechPermission()
        if (!granted) {
            Alert.alert('Permission Needed', 'Microphone access is required for voice search.')
            return
        }

        startSpeechRecognition({
            onResult: (text) => setSearch(text),
            onError: (code) => {
                if (code === 'no-speech' || code === 'aborted') return
                Alert.alert('Error', 'Voice recognition failed. Please try again.')
            },
        })
    }

    const filtered = productList.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase())
        return matchesSearch && matchesCategory(p.category, activeCategory)
    })

    if (loading) {
        return (
            <View style={styles.container}>
                <ScreenHeader>
                    <Text style={styles.headerTitle}>Catalog</Text>
                </ScreenHeader>
                <View style={styles.loadingBox}>
                    <ActivityIndicator size="small" color="#1E3A5F" />
                    <Text style={styles.loadingText}>Loading products...</Text>
                </View>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            <ScreenHeader>
                <Text style={styles.headerTitle}>Catalog</Text>
            </ScreenHeader>
            <FlatList
                data={filtered}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={styles.row}
                contentContainerStyle={styles.list}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                    <ProductCard
                        item={item}
                        onAdd={(product) => addItem({ ...product, qty: 1 })}
                        onLongPress={handleProductLongPress}
                    />
                )}
                ListEmptyComponent={
                    <View style={styles.emptyBox}>
                        <Feather name="search" size={36} color="#D1D5DB" />
                        <Text style={styles.emptyTitle}>
                            {search || activeCategory !== 'All' ? 'No matching products' : 'No products yet'}
                        </Text>
                        <Text style={styles.emptySub}>
                            {search || activeCategory !== 'All'
                                ? 'Try a different search or category.'
                                : 'Add a product to start building your catalog.'}
                        </Text>
                    </View>
                }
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
                                <TouchableOpacity style={styles.bannerButton} onPress={openAddForm}>
                                    <Text style={styles.bannerButtonText}>
                                        <Feather name="plus" size={12} color="#F5A623" /> Add product
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            <Feather name="tool" size={48} color="#FCEBEB" style={{ opacity: 0.6 }} />
                        </View>

                        {/* Categories */}
                        <View style={styles.categorySection}>
                            <Text style={styles.sectionLabel}>Material types</Text>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.categoryScroll}
                            >
                                {PLUMBING_CATEGORIES.map(cat => (
                                    <CategoryCircle
                                        key={cat.label}
                                        item={cat as CategoryItem}
                                        active={activeCategory === cat.label}
                                        onPress={() => setActiveCategory(activeCategory === cat.label ? 'All' : cat.label)}
                                    />
                                ))}
                            </ScrollView>
                        </View>

                        {/* Add / Edit product form */}
                        {showForm && (
                            <View style={styles.form}>
                                <View style={styles.formHeader}>
                                    <Text style={styles.formTitle}>
                                        {editingId ? 'Edit Product' : 'Add Product'}
                                    </Text>
                                    <TouchableOpacity onPress={closeForm} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <Feather name="x" size={18} color="#6B7280" />
                                    </TouchableOpacity>
                                </View>

                                <TouchableOpacity style={styles.imagePicker} onPress={handlePickImage}>
                                    {newProduct.imageUri ? (
                                        <View style={styles.formImageWrap}>
                                            <Image source={{ uri: newProduct.imageUri }} style={styles.formImage} contentFit="cover" />
                                            <TouchableOpacity
                                                style={styles.removeImageBtn}
                                                onPress={() => setNewProduct(prev => ({ ...prev, imageUri: null }))}
                                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                            >
                                                <Feather name="x" size={14} color="#FFFFFF" />
                                            </TouchableOpacity>
                                        </View>
                                    ) : (
                                        <>
                                            <Feather name="camera" size={24} color="#9CA3AF" />
                                            <Text style={styles.imagePickerText}>Add product photo (optional)</Text>
                                        </>
                                    )}
                                </TouchableOpacity>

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
                                    keyboardType="decimal-pad"
                                    value={newProduct.price}
                                    onChangeText={t => setNewProduct(prev => ({ ...prev, price: t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1') }))}
                                />

                                <Text style={styles.formLabel}>Category</Text>
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.chipScroll}
                                    keyboardShouldPersistTaps="handled"
                                >
                                    {PLUMBING_CATEGORIES.filter(c => c.label !== 'All').map(c => (
                                        <TouchableOpacity
                                            key={c.label}
                                            style={[styles.chip, newProduct.category === c.label && styles.chipActive]}
                                            onPress={() => setNewProduct(prev => ({ ...prev, category: c.label }))}
                                        >
                                            <CategoryIcon icon={c.icon as CategoryIconName} size={14} color={newProduct.category === c.label ? '#FFFFFF' : c.color} />
                                            <Text style={[styles.chipText, newProduct.category === c.label && styles.chipTextActive]}>
                                                {c.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                <Text style={styles.formLabel}>Unit</Text>
                                <View style={styles.unitWrap}>
                                    {PRODUCT_UNITS.map(u => (
                                        <TouchableOpacity
                                            key={u}
                                            style={[styles.unitChip, newProduct.unit === u && styles.unitChipActive]}
                                            onPress={() => setNewProduct(prev => ({ ...prev, unit: u }))}
                                        >
                                            <Text style={[styles.unitChipText, newProduct.unit === u && styles.unitChipTextActive]}>
                                                {u}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <View style={styles.formRow}>
                                    <TouchableOpacity
                                        style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                                        onPress={handleSaveProduct}
                                        disabled={saving}
                                    >
                                        {saving ? (
                                            <ActivityIndicator color="#F5A623" size="small" />
                                        ) : (
                                            <Text style={styles.saveButtonText}>{editingId ? 'Save Changes' : 'Save Product'}</Text>
                                        )}
                                    </TouchableOpacity>
                                    <TouchableOpacity style={styles.cancelButton} onPress={closeForm}>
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
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    headerCount: { fontSize: 12, color: '#F5A623', fontWeight: '600' },
    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: '#6B7280' },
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
    categorySection: { marginBottom: 8 },
    sectionLabel: { fontSize: 14, fontWeight: 'bold', color: '#1E3A5F', marginBottom: 10, paddingHorizontal: 16 },
    categoryScroll: {
        paddingHorizontal: 16,
        gap: 12,
    },
    categoryItem: { alignItems: 'center', gap: 6, width: 72 },
    categoryCircle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryCircleActive: { borderWidth: 2, borderColor: '#F5A623' },
    categoryLabel: { fontSize: 10, color: '#6B7280', textAlign: 'center' },
    form: {
        backgroundColor: '#FFFFFF',
        marginHorizontal: 16,
        marginBottom: 16,
        padding: 16,
        borderRadius: 10,
        gap: 10,
        elevation: 2,
    },
    formHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    formTitle: { fontSize: 15, fontWeight: '700', color: '#1E3A5F' },
    formLabel: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginTop: 2 },
    imagePicker: {
        height: 120,
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        overflow: 'hidden',
    },
    formImageWrap: { width: '100%', height: '100%' },
    formImage: { width: '100%', height: '100%' },
    removeImageBtn: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: 'rgba(0,0,0,0.55)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    imagePickerText: { fontSize: 13, color: '#6B7280' },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        padding: 10,
        fontSize: 15,
        color: '#1E3A5F',
    },
    chipScroll: { gap: 8, paddingRight: 4 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#FAFAFA',
    },
    chipActive: {
        backgroundColor: '#1E3A5F',
        borderColor: '#1E3A5F',
    },
    chipText: { fontSize: 12, color: '#4B5563', fontWeight: '600' },
    chipTextActive: { color: '#F5A623' },
    unitWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    unitChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#FAFAFA',
    },
    unitChipActive: {
        backgroundColor: '#FEF3C7',
        borderColor: '#F5A623',
    },
    unitChipText: { fontSize: 12, color: '#4B5563', fontWeight: '600' },
    unitChipTextActive: { color: '#92400E' },
    formRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
    saveButton: {
        flex: 1,
        backgroundColor: '#1E3A5F',
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        minHeight: 44,
        justifyContent: 'center',
    },
    saveButtonDisabled: { opacity: 0.7 },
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
    productImage: {
        width: '100%',
        height: 70,
        borderRadius: 8,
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
    emptyBox: {
        paddingHorizontal: 32,
        paddingVertical: 48,
        alignItems: 'center',
        gap: 8,
    },
    emptyTitle: { fontSize: 15, fontWeight: '700', color: '#6B7280' },
    emptySub: { fontSize: 13, color: '#9CA3AF', textAlign: 'center' },
})