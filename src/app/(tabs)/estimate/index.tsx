import { Feather } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { supabase } from '../../../services/supabase'
import useAuthStore from '../../../stores/authStore'
import useEstimateStore from '../../../stores/estimateStore'
import { generateEstimatePdf } from '../../../utils/generatePdf'
import { parseVoiceEstimate } from '../../../utils/voiceParser'

export default function EstimateScreen() {
    const clientName = useEstimateStore(state => state.clientName)
    const lineItems = useEstimateStore(state => state.lineItems)
    const laborItems = useEstimateStore(state => state.laborItems)
    const setClientName = useEstimateStore(state => state.setClientName)
    const updateQty = useEstimateStore(state => state.updateQty)
    const removeItem = useEstimateStore(state => state.removeItem)
    const updateLabor = useEstimateStore(state => state.updateLabor)
    const addLaborLine = useEstimateStore(state => state.addLaborLine)
    const clearEstimate = useEstimateStore(state => state.clearEstimate)
    const addItem = useEstimateStore(state => state.addItem)
    const updateItemField = useEstimateStore(state => state.updateItemField)
    const user = useAuthStore(state => state.user)

    const [businessProfile, setBusinessProfile] = useState(null)
    const [catalogProducts, setCatalogProducts] = useState([])
    const [isListening, setIsListening] = useState(false)
    const [showCustomForm, setShowCustomForm] = useState(false)
    const [customName, setCustomName] = useState('')
    const [customPrice, setCustomPrice] = useState('')
    const [editingAmounts, setEditingAmounts] = useState({})
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        loadData()
    }, [])

    async function loadData() {
        try {
            const [{ data: products }, { data: profile }] = await Promise.all([
                supabase.from('products').select('*'),
                supabase.from('business_profile').select('*').eq('user_id', user?.id).limit(1)
            ])
            if (products) setCatalogProducts(products)
            if (profile?.length > 0) setBusinessProfile(profile[0])
        } catch (e) {
            console.error('Failed to load data', e)
        }
    }

    const itemsTotal = lineItems.reduce((sum, item) => {
        return sum + (Number(item.price) * Number(item.qty || 1))
    }, 0)

    const laborTotal = laborItems.reduce((sum, item) => {
        return sum + Number(item.amount || 0)
    }, 0)

    const grandTotal = itemsTotal + laborTotal

    function handleAddCustomItem() {
        if (!customName.trim() || !customPrice.trim()) {
            Alert.alert('Missing Info', 'Please enter an item name and price.')
            return
        }
        const price = Number(customPrice)
        if (isNaN(price) || price <= 0) {
            Alert.alert('Invalid Price', 'Please enter a valid positive price.')
            return
        }
        addItem({
            id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: customName.trim(),
            price: price,
            qty: 1,
            unit: 'unit',
            isCustom: true,
        })
        setCustomName('')
        setCustomPrice('')
        setShowCustomForm(false)
    }

    async function handleSave() {
        if (!clientName.trim()) {
            Alert.alert('Missing Info', 'Please enter a client name')
            return
        }
        if (lineItems.length === 0 && laborTotal === 0) {
            Alert.alert('Empty Estimate', 'Please add at least one item')
            return
        }
        if (!user?.id) {
            Alert.alert('Not Logged In', 'You must be logged in')
            return
        }

        setSaving(true)
        const { error } = await supabase.from('estimates').insert([{
            client_name: clientName.trim(),
            line_items: lineItems,
            labor_items: laborItems,
            items_total: itemsTotal,
            labor_total: laborTotal,
            grand_total: grandTotal,
            user_id: user.id,
        }])

        if (error) {
            setSaving(false)
            Alert.alert('Error', 'Failed to save estimate. Please try again.')
            return
        }
        setSaving(false)
        Alert.alert('Saved', `Estimate saved! Total: GHS ${grandTotal.toFixed(2)}`)
        clearEstimate()
    }

    async function handleGeneratePdf() {
        if (!clientName.trim()) {
            Alert.alert('Missing Info', 'Please enter a client name')
            return
        }
        await generateEstimatePdf({
            businessName: businessProfile?.business_name,
            contact: businessProfile?.contact,
            clientName, lineItems, laborItems, itemsTotal, laborTotal, grandTotal,
        })
    }

    function processVoiceText(text) {
        if (!text.trim()) return
        const result = parseVoiceEstimate(text, catalogProducts)

        result.items.forEach(item => {
            addItem({
                ...item,
                id: item.id || `voice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
            })
        })

        if (result.laborAmount > 0) {
            const currentLabor = useEstimateStore.getState().laborItems
            let targetLabor = currentLabor[0]
            if (!targetLabor) {
                addLaborLine()
                targetLabor = useEstimateStore.getState().laborItems[0]
            }
            if (targetLabor) {
                updateLabor(targetLabor.id, String(result.laborAmount))
            }
        }

        if (result.items.length > 0) {
            Alert.alert('Voice Added', `Added ${result.items.length} item(s)!`)
        }
    }

    function startListening() {
        if (Platform.OS !== 'web') {
            Alert.alert('Not Available', 'Voice input is only available in the web version for now.')
            return
        }
        if (typeof window === 'undefined' || !window.webkitSpeechRecognition) {
            Alert.alert('Not Supported', 'Voice input only works in Chrome browser.')
            return
        }
        setIsListening(true)
        const recognition = new window.webkitSpeechRecognition()
        recognition.lang = 'en-US'
        recognition.continuous = false
        recognition.interimResults = false
        recognition.onresult = (event) => {
            const spokenText = event.results[0][0].transcript
            processVoiceText(spokenText)
            setIsListening(false)
        }
        recognition.onerror = () => {
            setIsListening(false)
            Alert.alert('Error', 'Voice recognition failed. Please try again.')
        }
        recognition.onend = () => setIsListening(false)
        recognition.start()
    }

    function getAmountDisplay(item) {
        if (editingAmounts[item.id] !== undefined) {
            return editingAmounts[item.id]
        }
        return String((Number(item.price) * Number(item.qty || 1)).toFixed(2))
    }

    function handleAmountChange(itemId, text) {
        setEditingAmounts(prev => ({ ...prev, [itemId]: text }))
    }

    function handleAmountBlur(item) {
        const text = editingAmounts[item.id]
        if (text === undefined) return

        const total = Number(text) || 0
        const qty = Number(item.qty) || 1
        const newPrice = qty > 0 ? total / qty : 0

        updateItemField(item.id, 'price', Number(newPrice.toFixed(2)))
        setEditingAmounts(prev => {
            const next = { ...prev }
            delete next[item.id]
            return next
        })
    }

    function confirmClear() {
        Alert.alert(
            'Clear Estimate?',
            'This will remove all items. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: clearEstimate }
            ]
        )
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>New Estimate</Text>
                <Text style={styles.headerSub}>#{Date.now().toString().slice(-6)}</Text>
            </View>

            <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                {/* CLIENT */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="user" size={16} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Client</Text>
                    </View>
                    <TextInput
                        style={styles.input}
                        placeholder="Enter client name"
                        placeholderTextColor="#9CA3AF"
                        value={clientName}
                        onChangeText={setClientName}
                    />
                </View>

                {/* MATERIALS */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="box" size={16} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Materials</Text>
                        <Text style={styles.badge}>{lineItems.length}</Text>
                    </View>

                    {/* Add Custom Item Toggle */}
                    <TouchableOpacity style={styles.addCustomToggle} onPress={() => setShowCustomForm(!showCustomForm)}>
                        <Feather name={showCustomForm ? "chevron-up" : "plus-circle"} size={16} color="#F5A623" />
                        <Text style={styles.addCustomText}>Add custom item</Text>
                    </TouchableOpacity>

                    {/* Custom Item Form */}
                    {showCustomForm && (
                        <View style={styles.customForm}>
                            <TextInput
                                style={[styles.input, { flex: 1 }]}
                                placeholder="Item name"
                                placeholderTextColor="#9CA3AF"
                                value={customName}
                                onChangeText={setCustomName}
                            />
                            <TextInput
                                style={[styles.input, { width: 90, textAlign: 'center' }]}
                                placeholder="Price"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="decimal-pad"
                                value={customPrice}
                                onChangeText={setCustomPrice}
                            />
                            <TouchableOpacity style={styles.addCustomBtn} onPress={handleAddCustomItem}>
                                <Feather name="check" size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Items List */}
                    {lineItems.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Feather name="package" size={28} color="#D1D5DB" />
                            <Text style={styles.emptyText}>No items added</Text>
                            <Text style={styles.emptySub}>Add from catalog or create custom</Text>
                        </View>
                    ) : (
                        lineItems.map(item => (
                            <View key={item.id} style={styles.itemRow}>
                                <View style={styles.itemInfo}>
                                    {item.isCustom ? (
                                        <TextInput
                                            style={styles.itemNameInput}
                                            value={item.name}
                                            onChangeText={text => updateItemField(item.id, 'name', text)}
                                        />
                                    ) : (
                                        <>
                                            <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                                            <Text style={styles.itemPrice}>GHS {item.price} / {item.unit}</Text>
                                        </>
                                    )}
                                </View>

                                <View style={styles.itemControls}>
                                    <View style={styles.qtyBox}>
                                        <TouchableOpacity
                                            style={styles.qtyBtn}
                                            onPress={() => updateQty(item.id, String(Math.max(1, (Number(item.qty) || 1) - 1)))}
                                        >
                                            <Feather name="minus" size={12} color="#6B7280" />
                                        </TouchableOpacity>
                                        <TextInput
                                            style={styles.qtyInput}
                                            keyboardType="numeric"
                                            value={String(item.qty || 1)}
                                            onChangeText={qty => updateQty(item.id, qty)}
                                        />
                                        <TouchableOpacity
                                            style={styles.qtyBtn}
                                            onPress={() => updateQty(item.id, String((Number(item.qty) || 1) + 1))}
                                        >
                                            <Feather name="plus" size={12} color="#6B7280" />
                                        </TouchableOpacity>
                                    </View>

                                    <TextInput
                                        style={styles.amountInput}
                                        keyboardType="decimal-pad"
                                        value={getAmountDisplay(item)}
                                        onChangeText={text => handleAmountChange(item.id, text)}
                                        onBlur={() => handleAmountBlur(item)}
                                    />

                                    <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.deleteBtn}>
                                        <Feather name="trash-2" size={16} color="#EF4444" />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ))
                    )}
                </View>

                {/* LABOR */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="tool" size={16} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Labor</Text>
                    </View>

                    {laborItems.map(item => (
                        <View key={item.id} style={styles.laborRow}>
                            <Text style={styles.laborDesc}>{item.description}</Text>
                            <TextInput
                                style={styles.laborInput}
                                placeholder="0.00"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="decimal-pad"
                                value={item.amount}
                                onChangeText={amount => updateLabor(item.id, amount)}
                            />
                        </View>
                    ))}

                    <TouchableOpacity style={styles.addLaborBtn} onPress={addLaborLine}>
                        <Feather name="plus" size={14} color="#F5A623" />
                        <Text style={styles.addLaborText}>Add labor line</Text>
                    </TouchableOpacity>
                </View>

                {/* SUMMARY */}
                <View style={styles.summary}>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Materials</Text>
                        <Text style={styles.summaryValue}>GHS {itemsTotal.toFixed(2)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Labor</Text>
                        <Text style={styles.summaryValue}>GHS {laborTotal.toFixed(2)}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.summaryRow}>
                        <Text style={styles.totalLabel}>Total</Text>
                        <Text style={styles.totalValue}>GHS {grandTotal.toFixed(2)}</Text>
                    </View>
                </View>

                {/* ACTIONS */}
                <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
                    <Feather name="check" size={18} color="#1E3A5F" />
                    <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Estimate'}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.clearButton} onPress={confirmClear}>
                    <Feather name="x" size={18} color="#EF4444" />
                    <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.pdfButton} onPress={handleGeneratePdf}>
                    <Feather name="file-text" size={18} color="#F5A623" />
                    <Text style={styles.pdfButtonText}>Generate PDF</Text>
                </TouchableOpacity>

                <View style={{ height: 90 }} />
            </ScrollView>

            {/* FLOATING MIC */}
            <TouchableOpacity
                style={[styles.floatingMic, isListening && styles.floatingMicActive]}
                onPress={startListening}
                activeOpacity={0.85}
            >
                <View style={styles.micOuter}>
                    <View style={styles.micInner}>
                        <Feather name="mic" size={24} color="#FFFFFF" />
                    </View>
                </View>
                {isListening && (
                    <>
                        <View style={styles.pulse1} />
                        <View style={styles.pulse2} />
                    </>
                )}
            </TouchableOpacity>

            {isListening && (
                <View style={styles.listeningLabel}>
                    <Text style={styles.listeningText}>Listening...</Text>
                </View>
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
    headerSub: { fontSize: 12, color: '#F5A623', fontFamily: 'monospace' },

    body: { padding: 12 },

    section: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 14,
        marginBottom: 10,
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
    badge: {
        backgroundColor: '#F3F4F6',
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 2,
        fontSize: 11,
        fontWeight: '700',
        color: '#6B7280',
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

    // Custom Item
    addCustomToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        marginBottom: 4,
    },
    addCustomText: { color: '#F5A623', fontWeight: '700', fontSize: 13 },
    customForm: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 10,
    },
    addCustomBtn: {
        width: 40,
        height: 40,
        borderRadius: 10,
        backgroundColor: '#1E3A5F',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // Empty State
    emptyBox: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 6,
    },
    emptyText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
    emptySub: { fontSize: 12, color: '#9CA3AF' },

    // Item Row
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 8,
    },
    itemInfo: {
        flex: 1,
        minWidth: 0,
    },
    itemName: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E3A5F',
    },
    itemNameInput: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1E3A5F',
        borderBottomWidth: 1,
        borderBottomColor: '#F5A623',
        paddingVertical: 2,
    },
    itemPrice: {
        fontSize: 11,
        color: '#9CA3AF',
        marginTop: 2,
    },

    // Controls
    itemControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    qtyBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 8,
        padding: 2,
    },
    qtyBtn: {
        width: 26,
        height: 26,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
    },
    qtyInput: {
        width: 28,
        textAlign: 'center',
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        padding: 0,
    },
    amountInput: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        backgroundColor: '#FEF3C7',
        borderRadius: 8,
        width: 70,
        textAlign: 'right',
        paddingVertical: 6,
        paddingHorizontal: 8,
    },
    deleteBtn: {
        padding: 4,
    },

    // Labor
    laborRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    laborDesc: {
        fontSize: 14,
        color: '#4B5563',
        fontWeight: '500',
        flex: 1,
    },
    laborInput: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 8,
        padding: 8,
        width: 90,
        textAlign: 'right',
        fontSize: 14,
        color: '#1E3A5F',
        fontWeight: '600',
        backgroundColor: '#FAFAFA',
    },
    addLaborBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        alignSelf: 'flex-start',
    },
    addLaborText: { color: '#F5A623', fontWeight: '700', fontSize: 13 },

    // Summary
    summary: {
        backgroundColor: '#1E3A5F',
        borderRadius: 16,
        padding: 16,
        gap: 8,
        marginTop: 4,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    summaryLabel: { color: '#94A3B8', fontSize: 13 },
    summaryValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
    divider: { height: 1, backgroundColor: '#2D4E73', marginVertical: 4 },
    totalLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    totalValue: { color: '#F5A623', fontSize: 20, fontWeight: '800' },

    // Action Buttons
    saveButton: {
        backgroundColor: '#F5A623',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginTop: 4,
    },
    saveButtonText: { color: '#1E3A5F', fontWeight: '700', fontSize: 15 },
    clearButton: {
        backgroundColor: '#FFFFFF',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: '#FEE2E2',
    },
    clearButtonText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },
    pdfButton: {
        backgroundColor: '#1E3A5F',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 8,
    },
    pdfButtonText: { color: '#F5A623', fontWeight: '700', fontSize: 15 },

    // Floating Mic
    floatingMic: {
        position: 'absolute',
        bottom: 20,
        right: 16,
        width: 60,
        height: 60,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
    },
    micOuter: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#1E3A5F',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#1E3A5F',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
        elevation: 8,
    },
    micInner: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#F5A623',
        alignItems: 'center',
        justifyContent: 'center',
    },
    floatingMicActive: {
        // Active state
    },
    pulse1: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 2,
        borderColor: '#F5A623',
        opacity: 0.4,
    },
    pulse2: {
        position: 'absolute',
        width: 76,
        height: 76,
        borderRadius: 38,
        borderWidth: 2,
        borderColor: '#F5A623',
        opacity: 0.2,
    },
    listeningLabel: {
        position: 'absolute',
        bottom: 88,
        right: 16,
        backgroundColor: '#1E3A5F',
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: 16,
    },
    listeningText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontWeight: '700',
    },
})