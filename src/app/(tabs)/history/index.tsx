import { Feather } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useState } from 'react'
import { Alert, FlatList, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { supabase } from '../../../services/supabase'
import useAuthStore from '../../../stores/authStore'
import { generateEstimatePdf } from '../../../utils/generatePdf'

function EstimateCard({ item, onPress, onLongPress }) {
    return (
        <TouchableOpacity
            style={styles.card}
            onPress={() => onPress(item)}
            onLongPress={() => onLongPress?.(item)}
            activeOpacity={0.7}
            delayLongPress={500}
        >
            <View style={styles.cardLeft}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {(item.client_name || '?').charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.cardInfo}>
                    <Text style={styles.clientName} numberOfLines={1}>{item.client_name}</Text>
                    <Text style={styles.date}>
                        {new Date(item.created_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </Text>
                </View>
            </View>
            <View style={styles.cardRight}>
                <Text style={styles.total}>GHS {Number(item.grand_total).toFixed(2)}</Text>
                <Feather name="chevron-right" size={16} color="#9CA3AF" />
            </View>
        </TouchableOpacity>
    )
}

export default function HistoryScreen() {
    const [estimates, setEstimates] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [isOnline, setIsOnline] = useState(true)
    const [selected, setSelected] = useState(null)
    const [search, setSearch] = useState('')
    const [isEditing, setIsEditing] = useState(false)
    const [businessProfile, setBusinessProfile] = useState(null)

    const [editClientName, setEditClientName] = useState('')
    const [editLineItems, setEditLineItems] = useState([])
    const [editLaborItems, setEditLaborItems] = useState([])

    const user = useAuthStore(state => state.user)

    useEffect(() => {
        loadData()
    }, [])

    async function checkOnline() {
        try {
            await fetch('https://www.google.com/favicon.ico', { method: 'HEAD', mode: 'no-cors' })
            return true
        } catch {
            return false
        }
    }

    async function loadData() {
        setLoading(true)
        const online = await checkOnline()
        setIsOnline(online)

        if (online) {
            await fetchEstimates()
            await fetchBusinessProfile()
        } else {
            const cached = await AsyncStorage.getItem('cached_estimates')
            if (cached) setEstimates(JSON.parse(cached))
            Alert.alert('Offline Mode', 'Showing cached estimates. Connect to sync.')
        }
        setLoading(false)
    }

    async function fetchEstimates() {
        const { data, error } = await supabase
            .from('estimates')
            .select('*')
            .eq('user_id', user?.id)
            .order('created_at', { ascending: false })

        if (error) {
            console.log('Error fetching estimates:', error.message)
            const cached = await AsyncStorage.getItem('cached_estimates')
            if (cached) setEstimates(JSON.parse(cached))
        } else {
            setEstimates(data)
            await AsyncStorage.setItem('cached_estimates', JSON.stringify(data))
        }
    }

    async function fetchBusinessProfile() {
        const { data } = await supabase
            .from('business_profile')
            .select('*')
            .eq('user_id', user?.id)
            .limit(1)
        if (data && data.length > 0) setBusinessProfile(data[0])
    }

    const onRefresh = useCallback(async () => {
        setRefreshing(true)
        await fetchEstimates()
        setRefreshing(false)
    }, [])

    async function handleDeleteEstimate(item) {
        Alert.alert(
            'Delete Estimate',
            `Delete estimate for ${item.client_name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await supabase
                            .from('estimates')
                            .delete()
                            .eq('id', item.id)

                        if (error) {
                            Alert.alert('Error', 'Failed to delete estimate')
                        } else {
                            await fetchEstimates()
                            Alert.alert('Deleted', 'Estimate removed')
                        }
                    }
                }
            ]
        )
    }

    async function handleDuplicateEstimate(item) {
        const { error } = await supabase
            .from('estimates')
            .insert([{
                client_name: item.client_name + ' (Copy)',
                line_items: item.line_items,
                labor_items: item.labor_items,
                items_total: item.items_total,
                labor_total: item.labor_total,
                grand_total: item.grand_total,
                user_id: user.id,
            }])

        if (error) {
            Alert.alert('Error', 'Failed to duplicate estimate')
        } else {
            await fetchEstimates()
            Alert.alert('Duplicated', 'Estimate copied successfully')
        }
    }

    function showEstimateActions(item) {
        Alert.alert(
            item.client_name,
            'GHS ' + Number(item.grand_total).toFixed(2),
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Duplicate', onPress: () => handleDuplicateEstimate(item) },
                { text: 'Delete', style: 'destructive', onPress: () => handleDeleteEstimate(item) },
            ]
        )
    }

    function enterEditMode(item) {
        setEditClientName(item.client_name)
        setEditLineItems(item.line_items.map(it => ({ ...it })))
        setEditLaborItems(item.labor_items.map(it => ({ ...it })))
        setIsEditing(true)
    }

    function cancelEdit() {
        setIsEditing(false)
        setEditClientName('')
        setEditLineItems([])
        setEditLaborItems([])
    }

    async function saveEdit() {
        const itemsTotal = editLineItems.reduce((sum, it) =>
            sum + (Number(it.price) * Number(it.qty || 1)), 0)
        const laborTotal = editLaborItems.reduce((sum, it) =>
            sum + Number(it.amount || 0), 0)
        const grandTotal = itemsTotal + laborTotal

        const { error } = await supabase
            .from('estimates')
            .update({
                client_name: editClientName,
                line_items: editLineItems,
                labor_items: editLaborItems,
                items_total: itemsTotal,
                labor_total: laborTotal,
                grand_total: grandTotal,
            })
            .eq('id', selected.id)

        if (error) {
            Alert.alert('Error', 'Failed to update estimate')
            return
        }

        setSelected(prev => ({
            ...prev,
            client_name: editClientName,
            line_items: editLineItems,
            labor_items: editLaborItems,
            items_total: itemsTotal,
            labor_total: laborTotal,
            grand_total: grandTotal,
        }))

        await fetchEstimates()
        setIsEditing(false)
        Alert.alert('Saved', 'Estimate updated successfully')
    }

    async function handleGeneratePdf() {
        if (!selected) return
        await generateEstimatePdf({
            businessName: businessProfile?.business_name,
            contact: businessProfile?.contact,
            clientName: selected.client_name,
            lineItems: selected.line_items,
            laborItems: selected.labor_items,
            itemsTotal: Number(selected.items_total || 0),
            laborTotal: Number(selected.labor_total || 0),
            grandTotal: Number(selected.grand_total || 0),
        })
    }

    function updateEditQty(index, qty) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], qty: Number(qty) || 1 }
            return next
        })
    }

    function updateEditPrice(index, price) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], price: Number(price) || 0 }
            return next
        })
    }

    function updateEditName(index, name) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], name }
            return next
        })
    }

    function removeEditItem(index) {
        setEditLineItems(prev => prev.filter((_, i) => i !== index))
    }

    function updateEditLabor(index, amount) {
        setEditLaborItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], amount }
            return next
        })
    }

    function removeEditLabor(index) {
        setEditLaborItems(prev => prev.filter((_, i) => i !== index))
    }

    function addEditLabor() {
        setEditLaborItems(prev => [...prev, { id: 'labor_' + Date.now(), description: 'Labor', amount: '' }])
    }

    function addEditItem() {
        setEditLineItems(prev => [...prev, {
            id: 'item_' + Date.now(),
            name: 'New Item',
            price: 0,
            qty: 1,
            unit: 'unit',
            isCustom: true,
        }])
    }

    const editItemsTotal = editLineItems.reduce((sum, it) =>
        sum + (Number(it.price) * Number(it.qty || 1)), 0)
    const editLaborTotal = editLaborItems.reduce((sum, it) =>
        sum + Number(it.amount || 0), 0)
    const editGrandTotal = editItemsTotal + editLaborTotal

    const filtered = estimates.filter(e =>
        e.client_name.toLowerCase().includes(search.toLowerCase())
    )

    if (loading) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>History</Text>
                </View>
                <View style={styles.loadingBox}>
                    <Feather name="loader" size={24} color="#1E3A5F" />
                    <Text style={styles.loadingText}>Loading...</Text>
                </View>
            </View>
        )
    }

    // ── EDIT VIEW ──
    if (selected && isEditing) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={cancelEdit} style={styles.backBtn}>
                        <Feather name="x" size={20} color="#EF4444" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitleDetail}>Edit Estimate</Text>
                    <TouchableOpacity onPress={saveEdit} style={styles.backBtn}>
                        <Feather name="check" size={20} color="#22C55E" />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.editBody} showsVerticalScrollIndicator={false}>
                    <View style={styles.editSection}>
                        <View style={styles.sectionHeader}>
                            <Feather name="user" size={14} color="#1E3A5F" />
                            <Text style={styles.sectionTitle}>Client</Text>
                        </View>
                        <TextInput
                            style={styles.input}
                            value={editClientName}
                            onChangeText={setEditClientName}
                            placeholder="Client name"
                            placeholderTextColor="#9CA3AF"
                        />
                    </View>

                    <View style={styles.editSection}>
                        <View style={styles.sectionHeader}>
                            <Feather name="box" size={14} color="#1E3A5F" />
                            <Text style={styles.sectionTitle}>Materials</Text>
                            <TouchableOpacity onPress={addEditItem} style={styles.addMiniBtn}>
                                <Feather name="plus" size={14} color="#F5A623" />
                            </TouchableOpacity>
                        </View>

                        {editLineItems.map((item, i) => (
                            <View key={item.id || i} style={styles.editItemRow}>
                                <View style={styles.editItemLeft}>
                                    <TextInput
                                        style={styles.editNameInput}
                                        value={item.name}
                                        onChangeText={text => updateEditName(i, text)}
                                        placeholder="Item name"
                                        placeholderTextColor="#9CA3AF"
                                    />
                                    <View style={styles.editPriceRow}>
                                        <Text style={styles.editLabel}>Qty:</Text>
                                        <TextInput
                                            style={styles.editQtyInput}
                                            keyboardType="numeric"
                                            value={String(item.qty || 1)}
                                            onChangeText={text => updateEditQty(i, text)}
                                        />
                                        <Text style={styles.editLabel}>Price:</Text>
                                        <TextInput
                                            style={styles.editPriceInput}
                                            keyboardType="numeric"
                                            value={String(item.price || 0)}
                                            onChangeText={text => updateEditPrice(i, text)}
                                        />
                                    </View>
                                </View>
                                <TouchableOpacity onPress={() => removeEditItem(i)} style={styles.editDelete}>
                                    <Feather name="trash-2" size={16} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                    <View style={styles.editSection}>
                        <View style={styles.sectionHeader}>
                            <Feather name="tool" size={14} color="#1E3A5F" />
                            <Text style={styles.sectionTitle}>Labor</Text>
                            <TouchableOpacity onPress={addEditLabor} style={styles.addMiniBtn}>
                                <Feather name="plus" size={14} color="#F5A623" />
                            </TouchableOpacity>
                        </View>

                        {editLaborItems.map((item, i) => (
                            <View key={item.id || i} style={styles.editLaborRow}>
                                <TextInput
                                    style={[styles.input, { flex: 1 }]}
                                    value={item.description}
                                    onChangeText={text => {
                                        setEditLaborItems(prev => {
                                            const next = [...prev]
                                            next[i] = { ...next[i], description: text }
                                            return next
                                        })
                                    }}
                                    placeholder="Description"
                                    placeholderTextColor="#9CA3AF"
                                />
                                <TextInput
                                    style={[styles.input, { width: 90, textAlign: 'right' }]}
                                    keyboardType="numeric"
                                    value={item.amount}
                                    onChangeText={text => updateEditLabor(i, text)}
                                    placeholder="0.00"
                                    placeholderTextColor="#9CA3AF"
                                />
                                <TouchableOpacity onPress={() => removeEditLabor(i)} style={styles.editDelete}>
                                    <Feather name="trash-2" size={16} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Materials</Text>
                            <Text style={styles.summaryValue}>GHS {editItemsTotal.toFixed(2)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Labor</Text>
                            <Text style={styles.summaryValue}>GHS {editLaborTotal.toFixed(2)}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.summaryRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>GHS {editGrandTotal.toFixed(2)}</Text>
                        </View>
                    </View>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        )
    }

    // ── DETAIL VIEW ──
    if (selected) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => setSelected(null)} style={styles.backBtn}>
                        <Feather name="arrow-left" size={20} color="#F5A623" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitleDetail} numberOfLines={1}>{selected.client_name}</Text>
                    <TouchableOpacity onPress={() => enterEditMode(selected)} style={styles.backBtn}>
                        <Feather name="edit-2" size={18} color="#F5A623" />
                    </TouchableOpacity>
                </View>

                <View style={styles.detailMeta}>
                    <View style={styles.metaItem}>
                        <Feather name="calendar" size={14} color="#6B7280" />
                        <Text style={styles.metaText}>
                            {new Date(selected.created_at).toLocaleDateString('en-GB', {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                            })}
                        </Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Feather name="hash" size={14} color="#6B7280" />
                        <Text style={styles.metaText}>EST-{selected.id?.slice(-6).toUpperCase()}</Text>
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.detailBody} showsVerticalScrollIndicator={false}>
                    <View style={styles.detailSection}>
                        <View style={styles.sectionHeader}>
                            <Feather name="box" size={14} color="#1E3A5F" />
                            <Text style={styles.sectionTitle}>Materials</Text>
                        </View>
                        {selected.line_items.length === 0 ? (
                            <Text style={styles.emptyDetail}>No materials</Text>
                        ) : (
                            selected.line_items.map((item, i) => (
                                <View key={i} style={styles.detailRow}>
                                    <View style={styles.detailLeft}>
                                        <Text style={styles.detailName} numberOfLines={1}>{item.name}</Text>
                                        <Text style={styles.detailQty}>{item.qty || 1} x GHS {Number(item.price).toFixed(2)}</Text>
                                    </View>
                                    <Text style={styles.detailValue}>
                                        GHS {(Number(item.price) * Number(item.qty || 1)).toFixed(2)}
                                    </Text>
                                </View>
                            ))
                        )}
                    </View>

                    <View style={styles.detailSection}>
                        <View style={styles.sectionHeader}>
                            <Feather name="tool" size={14} color="#1E3A5F" />
                            <Text style={styles.sectionTitle}>Labor</Text>
                        </View>
                        {selected.labor_items.length === 0 ? (
                            <Text style={styles.emptyDetail}>No labor charges</Text>
                        ) : (
                            selected.labor_items.map((item, i) => (
                                <View key={i} style={styles.detailRow}>
                                    <Text style={styles.detailName} numberOfLines={1}>{item.description}</Text>
                                    <Text style={styles.detailValue}>GHS {Number(item.amount || 0).toFixed(2)}</Text>
                                </View>
                            ))
                        )}
                    </View>

                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Materials</Text>
                            <Text style={styles.summaryValue}>GHS {Number(selected.items_total || 0).toFixed(2)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Labor</Text>
                            <Text style={styles.summaryValue}>GHS {Number(selected.labor_total || 0).toFixed(2)}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.summaryRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>GHS {Number(selected.grand_total || 0).toFixed(2)}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.pdfButton} onPress={handleGeneratePdf}>
                        <Feather name="file-text" size={18} color="#F5A623" />
                        <Text style={styles.pdfButtonText}>Generate PDF</Text>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        )
    }

    // ── LIST VIEW ──
    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>History</Text>
                <View style={styles.headerRight}>
                    {!isOnline && (
                        <View style={styles.offlineBadge}>
                            <Feather name="wifi-off" size={12} color="#EF4444" />
                            <Text style={styles.offlineText}>Offline</Text>
                        </View>
                    )}
                    <Text style={styles.headerCount}>{filtered.length} saved</Text>
                </View>
            </View>

            <View style={styles.searchWrap}>
                <View style={styles.searchBar}>
                    <Feather name="search" size={16} color="#9CA3AF" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search by client name..."
                        placeholderTextColor="#9CA3AF"
                        value={search}
                        onChangeText={setSearch}
                        returnKeyType="search"
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')}>
                            <Feather name="x" size={16} color="#9CA3AF" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {filtered.length === 0 ? (
                <View style={styles.emptyBox}>
                    <Feather name="inbox" size={40} color="#D1D5DB" />
                    <Text style={styles.emptyText}>
                        {search.length > 0 ? 'No matches found' : 'No estimates saved yet'}
                    </Text>
                    {search.length > 0 && (
                        <Text style={styles.emptySub}>Try a different search term</Text>
                    )}
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <EstimateCard
                            item={item}
                            onPress={setSelected}
                            onLongPress={showEstimateActions}
                        />
                    )}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor="#F5A623"
                            colors={['#F5A623']}
                        />
                    }
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6' },

    header: {
        backgroundColor: '#1E3A5F',
        paddingTop: Platform.OS === 'ios' ? 48 : 16,
        paddingBottom: 16,
        paddingHorizontal: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    headerCount: { fontSize: 12, color: '#F5A623', fontWeight: '600' },
    headerTitleDetail: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', flex: 1, textAlign: 'center' },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },

    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    offlineBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#FEE2E2',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    offlineText: {
        fontSize: 10,
        color: '#EF4444',
        fontWeight: '600',
    },

    searchWrap: { padding: 12, paddingBottom: 4 },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        gap: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: '#1E3A5F',
        paddingVertical: 0,
    },

    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: '#6B7280' },

    list: { padding: 12, paddingTop: 8, gap: 8 },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#1E3A5F',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 16, fontWeight: '700', color: '#F5A623' },
    cardInfo: { flex: 1, minWidth: 0 },
    clientName: { fontSize: 15, fontWeight: '700', color: '#1E3A5F' },
    date: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
    cardRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    total: { fontSize: 14, fontWeight: '700', color: '#1E3A5F' },

    emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 10 },
    emptyText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
    emptySub: { fontSize: 12, color: '#9CA3AF' },

    detailMeta: {
        flexDirection: 'row',
        gap: 16,
        padding: 16,
        paddingBottom: 8,
    },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontSize: 12, color: '#6B7280' },
    detailBody: { padding: 16, paddingTop: 8, gap: 12 },
    detailSection: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        flex: 1,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    detailLeft: { flex: 1, minWidth: 0 },
    detailName: { fontSize: 14, color: '#1E3A5F', fontWeight: '500' },
    detailQty: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
    detailValue: { fontSize: 14, fontWeight: '700', color: '#1E3A5F' },
    emptyDetail: { fontSize: 13, color: '#9CA3AF', paddingVertical: 8, fontStyle: 'italic' },

    summaryCard: {
        backgroundColor: '#1E3A5F',
        borderRadius: 14,
        padding: 16,
        gap: 8,
        marginTop: 4,
    },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    summaryLabel: { color: '#94A3B8', fontSize: 13 },
    summaryValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
    divider: { height: 1, backgroundColor: '#2D4E73', marginVertical: 4 },
    totalLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    totalValue: { color: '#F5A623', fontSize: 20, fontWeight: '800' },

    pdfButton: {
        backgroundColor: '#1E3A5F',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginTop: 8,
    },
    pdfButtonText: { color: '#F5A623', fontWeight: '700', fontSize: 15 },

    editBody: { padding: 12, gap: 10 },
    editSection: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        padding: 10,
        fontSize: 14,
        color: '#1E3A5F',
        backgroundColor: '#FAFAFA',
    },
    addMiniBtn: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
        alignItems: 'center',
        justifyContent: 'center',
    },
    editItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 8,
    },
    editItemLeft: { flex: 1, minWidth: 0 },
    editNameInput: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E3A5F',
        borderBottomWidth: 1,
        borderBottomColor: '#F5A623',
        paddingVertical: 4,
        marginBottom: 6,
    },
    editPriceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    editLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
    editQtyInput: {
        width: 44,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 6,
        padding: 4,
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        backgroundColor: '#FAFAFA',
    },
    editPriceInput: {
        width: 70,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 6,
        padding: 4,
        textAlign: 'right',
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        backgroundColor: '#FEF3C7',
    },
    editDelete: { padding: 4 },
    editLaborRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 8,
    },
})