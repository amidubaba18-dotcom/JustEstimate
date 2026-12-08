import { Feather } from '@expo/vector-icons'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Alert, BackHandler, FlatList, Platform, RefreshControl, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { ScreenHeader } from '../../../components/screen-header'
import EstimateImage from '../../../components/estimate-image'
import { addEstimate, deleteEstimate, getEstimates, getProfile, updateEstimate } from '../../../services/localStore'
import useAppStore from '../../../stores/appStore'
import type { Estimate, ExportData, LaborItem, LineItem } from '../../../types'
import { showEstimateExportOptions } from '../../../utils/generatePdf'
import { money, sanitizeQtyInput, toMoney, toNum, toQty } from '../../../utils/numbers'

function totalDueOf(item: Estimate) {
    return toNum(item.total_due !== undefined ? item.total_due : item.grand_total, 0)
}

type EstimateCardProps = {
    item: Estimate
    onPress: (item: Estimate) => void
    onLongPress?: (item: Estimate) => void
}

function EstimateCard({ item, onPress, onLongPress }: EstimateCardProps) {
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
                <Text style={styles.total}>{money(totalDueOf(item))}</Text>
                <Feather name="chevron-right" size={16} color="#9CA3AF" />
            </View>
        </TouchableOpacity>
    )
}

export default function HistoryScreen() {
    const [estimates, setEstimates] = useState<Estimate[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [selected, setSelected] = useState<Estimate | null>(null)
    const [search, setSearch] = useState('')
    const [isEditing, setIsEditing] = useState(false)
    const [businessProfile, setBusinessProfile] = useState<any>(null)

    const [editClientName, setEditClientName] = useState('')
    const [editLineItems, setEditLineItems] = useState<LineItem[]>([])
    const [editLaborItems, setEditLaborItems] = useState<LaborItem[]>([])
    const [editUseVat, setEditUseVat] = useState(false)
    const [editVatRate, setEditVatRate] = useState('')
    const previewRef = useRef<any>(null)

    const user = useAppStore(state => state.user)

    useEffect(() => {
        loadData()
    }, [])

    useEffect(() => {
        if (Platform.OS === 'web') return

        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (isEditing) {
                cancelEdit()
                return true
            }
            if (selected) {
                setSelected(null)
                return true
            }
            return false
        })

        return () => sub.remove()
    }, [isEditing, selected])

    async function loadData() {
        setLoading(true)
        const [estimates, profile] = await Promise.all([getEstimates(), getProfile()])
        setEstimates(estimates)
        setBusinessProfile(profile)
        setLoading(false)
    }

    const onRefresh = useCallback(async () => {
        setRefreshing(true)
        const estimates = await getEstimates()
        setEstimates(estimates)
        setRefreshing(false)
    }, [])

    async function handleDeleteEstimate(item: Estimate) {
        Alert.alert(
            'Delete Estimate',
            `Delete estimate for ${item.client_name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        await deleteEstimate(item.id)
                        if (selected?.id === item.id) setSelected(null)
                        await onRefresh()
                    }
                }
            ]
        )
    }

    async function handleDuplicateEstimate(item: Estimate) {
        await addEstimate({
            client_name: item.client_name + ' (Copy)',
            line_items: item.line_items,
            labor_items: item.labor_items,
            items_total: item.items_total,
            labor_total: item.labor_total,
            grand_total: item.grand_total,
            vat_rate: item.vat_rate,
            vat_amount: item.vat_amount,
            total_due: item.total_due,
        }, user?.id)

        await onRefresh()
        Alert.alert('Duplicated', 'Estimate copied successfully')
    }

    function showEstimateActions(item: Estimate) {
        Alert.alert(
            item.client_name,
            money(totalDueOf(item)),
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Duplicate', onPress: () => handleDuplicateEstimate(item) },
                { text: 'Delete', style: 'destructive', onPress: () => handleDeleteEstimate(item) },
            ]
        )
    }

    function enterEditMode(item: Estimate) {
        setEditClientName(item.client_name)
        setEditLineItems(item.line_items.map(it => ({ ...it })))
        setEditLaborItems(item.labor_items.map(it => ({ ...it })))
        setEditUseVat(toNum(item.vat_amount, 0) > 0)
        setEditVatRate(toNum(item.vat_rate, 0) > 0 ? String(item.vat_rate) : '')
        setIsEditing(true)
    }

    function cancelEdit() {
        setIsEditing(false)
        setEditClientName('')
        setEditLineItems([])
        setEditLaborItems([])
        setEditUseVat(false)
        setEditVatRate('')
    }

    async function saveEdit() {
        if (!editClientName.trim()) {
            Alert.alert('Missing Info', 'Please enter a client name')
            return
        }
        const itemsTotal = editLineItems.reduce((sum, it) =>
            sum + (toMoney(it.price) * toQty(it.qty)), 0)
        const laborTotal = editLaborItems.reduce((sum, it) =>
            sum + toMoney(it.amount), 0)
        const subtotal = itemsTotal + laborTotal
        const vatPercent = editUseVat ? toNum(editVatRate, 0) : 0
        const vatAmount = vatPercent > 0 ? Math.round(subtotal * vatPercent) / 100 : 0
        const totalDue = subtotal + vatAmount

        if (!selected) return

        const updated = await updateEstimate(selected.id, {
            client_name: editClientName.trim(),
            line_items: editLineItems,
            labor_items: editLaborItems,
            items_total: itemsTotal,
            labor_total: laborTotal,
            grand_total: subtotal,
            vat_rate: vatPercent,
            vat_amount: vatAmount,
            total_due: totalDue,
        })

        if (!updated) {
            Alert.alert('Error', 'Failed to update estimate')
            return
        }

        setSelected(updated)
        setEstimates(prev => {
            const next = prev.map(e => e.id === updated.id ? updated : e)
            return next
        })
        setIsEditing(false)
        Alert.alert('Saved', 'Estimate updated successfully')
    }

    function handleExport() {
        if (!selected) return

        const exportData: ExportData = {
            businessName: businessProfile?.business_name,
            contact: businessProfile?.contact,
            clientName: selected.client_name,
            lineItems: selected.line_items,
            laborItems: selected.labor_items,
            itemsTotal: toNum(selected.items_total, 0),
            laborTotal: toNum(selected.labor_total, 0),
            grandTotal: toNum(selected.grand_total, 0),
            vatRate: toNum(selected.vat_rate, 0),
            vatAmount: toNum(selected.vat_amount, 0),
            id: selected.id,
            date: new Date(selected.created_at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
            }),
        }

        showEstimateExportOptions(exportData, {
            onImage: async () => {
                await previewRef.current?.captureAndShare()
            },
        })
    }

    function updateEditQty(index: number, qty: string) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], qty: sanitizeQtyInput(qty) }
            return next
        })
    }

    function updateEditPrice(index: number, price: string) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], price: toMoney(price) }
            return next
        })
    }

    function updateEditName(index: number, name: string) {
        setEditLineItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], name }
            return next
        })
    }

    function removeEditItem(index: number) {
        setEditLineItems(prev => prev.filter((_, i) => i !== index))
    }

    function updateEditLabor(index: number, amount: string) {
        setEditLaborItems(prev => {
            const next = [...prev]
            next[index] = { ...next[index], amount }
            return next
        })
    }

    function removeEditLabor(index: number) {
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
            qty: '1',
            unit: 'unit',
            isCustom: true,
        }])
    }

    const editItemsTotal = editLineItems.reduce((sum, it) =>
        sum + (toMoney(it.price) * toQty(it.qty)), 0)
    const editLaborTotal = editLaborItems.reduce((sum, it) =>
        sum + toMoney(it.amount), 0)
    const editSubtotal = editItemsTotal + editLaborTotal
    const editVatPercent = editUseVat ? toNum(editVatRate, 0) : 0
    const editVatAmount = editVatPercent > 0 ? Math.round(editSubtotal * editVatPercent) / 100 : 0
    const editTotalDue = editSubtotal + editVatAmount

    const filtered = estimates.filter(e =>
        e.client_name.toLowerCase().includes(search.toLowerCase())
    )

    if (loading) {
        return (
            <View style={styles.container}>
                <ScreenHeader>
                    <Text style={styles.headerTitle}>History</Text>
                </ScreenHeader>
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
                <ScreenHeader>
                    <TouchableOpacity onPress={cancelEdit} style={styles.backBtn}>
                        <Feather name="x" size={20} color="#EF4444" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitleDetail}>Edit Estimate</Text>
                    <TouchableOpacity onPress={saveEdit} style={styles.backBtn}>
                        <Feather name="check" size={20} color="#22C55E" />
                    </TouchableOpacity>
                </ScreenHeader>

                <ScrollView contentContainerStyle={styles.editBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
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

                        {editLineItems.map((item, i) => {
                            const lineTotal = toMoney(item.price) * toQty(item.qty)
                            return (
                                <View key={item.id || i} style={styles.editItemCard}>
                                    <View style={styles.editItemHeader}>
                                        <TextInput
                                            style={styles.editNameInput}
                                            value={item.name}
                                            onChangeText={text => updateEditName(i, text)}
                                            placeholder="Item name"
                                            placeholderTextColor="#9CA3AF"
                                        />
                                        <TouchableOpacity onPress={() => removeEditItem(i)} style={styles.editDelete}>
                                            <Feather name="trash-2" size={16} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                    <View style={styles.editFieldsRow}>
                                        <View style={styles.editField}>
                                            <Text style={styles.editFieldLabel}>Qty</Text>
                                            <TextInput
                                                style={styles.editFieldInput}
                                                keyboardType="numeric"
                                                value={String(item.qty ?? '')}
                                                onChangeText={text => updateEditQty(i, text)}
                                            />
                                        </View>
                                        <View style={[styles.editField, styles.editFieldWide]}>
                                            <Text style={styles.editFieldLabel}>Unit (GHS)</Text>
                                            <TextInput
                                                style={[styles.editFieldInput, styles.editPriceField]}
                                                keyboardType="decimal-pad"
                                                value={String(item.price ?? '')}
                                                onChangeText={text => updateEditPrice(i, text)}
                                            />
                                        </View>
                                        <View style={styles.editField}>
                                            <Text style={styles.editFieldLabel}>Total</Text>
                                            <View style={styles.editTotalBadge}>
                                                <Text style={styles.editTotalText} numberOfLines={1} adjustsFontSizeToFit>
                                                    {lineTotal.toFixed(2)}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            )
                        })}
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
                            <View key={item.id || i} style={styles.editLaborCard}>
                                <TextInput
                                    style={[styles.input, styles.editLaborDesc]}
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
                                <View style={styles.editLaborAmountWrap}>
                                    <Text style={styles.editFieldLabel}>GHS</Text>
                                    <TextInput
                                        style={styles.editLaborAmount}
                                        keyboardType="decimal-pad"
                                        value={String(item.amount ?? '')}
                                        onChangeText={text => updateEditLabor(i, text)}
                                        placeholder="0.00"
                                        placeholderTextColor="#9CA3AF"
                                    />
                                </View>
                                <TouchableOpacity onPress={() => removeEditLabor(i)} style={styles.editDelete}>
                                    <Feather name="trash-2" size={16} color="#EF4444" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Materials</Text>
                            <Text style={styles.summaryValue}>{money(editItemsTotal)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Labor</Text>
                            <Text style={styles.summaryValue}>{money(editLaborTotal)}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <View style={styles.vatRowLeft}>
                                <Feather name="percent" size={14} color="#F5A623" />
                                <Text style={styles.summaryLabel}>VAT</Text>
                                <Switch
                                    value={editUseVat}
                                    onValueChange={setEditUseVat}
                                    trackColor={{ false: '#334155', true: '#F5A623' }}
                                    thumbColor="#FFFFFF"
                                    style={{ transform: [{ scaleX: 0.75 }, { scaleY: 0.75 }] }}
                                />
                                {editUseVat && (
                                    <View style={styles.vatInputWrap}>
                                        <TextInput
                                            style={styles.vatInput}
                                            keyboardType="decimal-pad"
                                            value={editVatRate}
                                            onChangeText={t => setEditVatRate(t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'))}
                                            maxLength={4}
                                        />
                                        <Text style={styles.vatPct}>%</Text>
                                    </View>
                                )}
                            </View>
                            <Text style={styles.summaryValue}>{money(editVatAmount)}</Text>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.summaryRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>{money(editTotalDue)}</Text>
                        </View>
                    </View>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </View>
        )
    }

    // ── DETAIL VIEW ──
    if (selected) {
        const vatAmount = toNum(selected.vat_amount, 0)
        return (
            <View style={styles.container}>
                <ScreenHeader>
                    <TouchableOpacity onPress={() => setSelected(null)} style={styles.backBtn}>
                        <Feather name="arrow-left" size={20} color="#F5A623" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitleDetail} numberOfLines={1}>{selected.client_name}</Text>
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={() => enterEditMode(selected)} style={styles.backBtn}>
                            <Feather name="edit-2" size={18} color="#F5A623" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteEstimate(selected)} style={styles.backBtn}>
                            <Feather name="trash-2" size={18} color="#EF4444" />
                        </TouchableOpacity>
                    </View>
                </ScreenHeader>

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
                            selected.line_items.map((item: LineItem, i: number) => (
                                <View key={item.id || i} style={styles.detailRow}>
                                    <View style={styles.detailLeft}>
                                        <Text style={styles.detailName} numberOfLines={1}>{item.name}</Text>
                                        <Text style={styles.detailQty}>{toQty(item.qty)} x {money(toMoney(item.price))}</Text>
                                    </View>
                                    <Text style={styles.detailValue}>
                                        {money(toMoney(item.price) * toQty(item.qty))}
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
                            selected.labor_items.map((item: LaborItem, i: number) => (
                                <View key={item.id || i} style={styles.detailRow}>
                                    <Text style={styles.detailName} numberOfLines={1}>{item.description}</Text>
                                    <Text style={styles.detailValue}>{money(toMoney(item.amount))}</Text>
                                </View>
                            ))
                        )}
                    </View>

                    <View style={styles.summaryCard}>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Materials</Text>
                            <Text style={styles.summaryValue}>{money(toNum(selected.items_total, 0))}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Labor</Text>
                            <Text style={styles.summaryValue}>{money(toNum(selected.labor_total, 0))}</Text>
                        </View>
                        {vatAmount > 0 && (
                            <View style={styles.summaryRow}>
                                <Text style={styles.summaryLabel}>VAT ({toNum(selected.vat_rate, 0)}%)</Text>
                                <Text style={styles.summaryValue}>{money(vatAmount)}</Text>
                            </View>
                        )}
                        <View style={styles.divider} />
                        <View style={styles.summaryRow}>
                            <Text style={styles.totalLabel}>Total</Text>
                            <Text style={styles.totalValue}>{money(totalDueOf(selected))}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.pdfButton} onPress={handleExport}>
                        <Feather name="share-2" size={18} color="#F5A623" />
                        <Text style={styles.pdfButtonText}>Export Estimate</Text>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
                </ScrollView>

                <EstimateImage
                    ref={previewRef}
                    data={{
                        businessName: businessProfile?.business_name,
                        contact: businessProfile?.contact,
                        clientName: selected.client_name,
                        lineItems: selected.line_items,
                        laborItems: selected.labor_items,
                        itemsTotal: toNum(selected.items_total, 0),
                        laborTotal: toNum(selected.labor_total, 0),
                        grandTotal: toNum(selected.grand_total, 0),
                        vatRate: toNum(selected.vat_rate, 0),
                        vatAmount,
                        id: selected.id,
                        date: new Date(selected.created_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                        }),
                    }}
                />
            </View>
        )
    }

    // ── LIST VIEW ──
    return (
        <View style={styles.container}>
            <ScreenHeader>
                <Text style={styles.headerTitle}>History</Text>
                <Text style={styles.headerCount}>{filtered.length} saved</Text>
            </ScreenHeader>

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

    headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    headerCount: { fontSize: 12, color: '#F5A623', fontWeight: '600' },
    headerTitleDetail: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', flex: 1, textAlign: 'center' },
    backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    headerActions: { flexDirection: 'row', alignItems: 'center' },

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
    vatRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    vatInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2D4E73',
        borderRadius: 8,
        paddingHorizontal: 8,
        marginLeft: 2,
    },
    vatInput: {
        width: 30,
        color: '#F5A623',
        fontWeight: '700',
        fontSize: 12,
        textAlign: 'right',
        paddingVertical: 4,
        paddingHorizontal: 0,
    },
    vatPct: { color: '#94A3B8', fontSize: 11 },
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
    editItemCard: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 10,
    },
    editItemHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    editNameInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
        color: '#1E3A5F',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: '#FAFAFA',
    },
    editFieldsRow: {
        flexDirection: 'row',
        gap: 8,
    },
    editField: {
        flex: 1,
        gap: 4,
    },
    editFieldWide: {
        flex: 2,
    },
    editFieldLabel: {
        fontSize: 10,
        color: '#9CA3AF',
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    editFieldInput: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 10,
        textAlign: 'center',
        fontSize: 15,
        fontWeight: '700',
        color: '#1E3A5F',
        backgroundColor: '#FAFAFA',
        minHeight: 42,
    },
    editPriceField: {
        textAlign: 'right',
        backgroundColor: '#FEF3C7',
        borderColor: '#FDE68A',
    },
    editTotalBadge: {
        backgroundColor: '#1E3A5F',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 10,
        minHeight: 42,
        justifyContent: 'center',
        alignItems: 'flex-end',
    },
    editTotalText: {
        fontSize: 14,
        fontWeight: '800',
        color: '#F5A623',
    },
    editDelete: { padding: 8, alignSelf: 'center' },
    editLaborCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 8,
    },
    editLaborDesc: {
        flex: 1,
        minWidth: 0,
    },
    editLaborAmountWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#FDE68A',
        paddingHorizontal: 10,
        paddingVertical: 6,
        minWidth: 110,
        maxWidth: 140,
        gap: 4,
        minHeight: 42,
    },
    editLaborAmount: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
        color: '#1E3A5F',
        textAlign: 'right',
        paddingVertical: 4,
        minWidth: 0,
    },
})