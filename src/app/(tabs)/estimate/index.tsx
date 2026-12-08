import { Feather } from '@expo/vector-icons'
import { useEffect, useRef, useState } from 'react'
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ScreenHeader } from '../../../components/screen-header'
import EstimateImage from '../../../components/estimate-image'
import { addEstimate, getProducts, getProfile } from '../../../services/localStore'
import useAppStore from '../../../stores/appStore'
import useEstimateStore from '../../../stores/estimateStore'
import type { ExportData, LineItem, Product } from '../../../types'
import { showEstimateExportOptions } from '../../../utils/generatePdf'
import { money, toMoney, toNum, toQty } from '../../../utils/numbers'
import { isSpeechRecognitionAvailable, requestSpeechPermission, startSpeechRecognition } from '../../../utils/speech'
import { parseVoiceEstimate } from '../../../utils/voiceParser'

export default function EstimateScreen() {
    const clientName = useEstimateStore(state => state.clientName)
    const lineItems = useEstimateStore(state => state.lineItems)
    const laborItems = useEstimateStore(state => state.laborItems)
    const setClientName = useEstimateStore(state => state.setClientName)
    const updateQty = useEstimateStore(state => state.updateQty)
    const removeItem = useEstimateStore(state => state.removeItem)
    const updateLabor = useEstimateStore(state => state.updateLabor)
    const updateLaborField = useEstimateStore(state => state.updateLaborField)
    const addLaborLine = useEstimateStore(state => state.addLaborLine)
    const removeLabor = useEstimateStore(state => state.removeLabor)
    const clearEstimate = useEstimateStore(state => state.clearEstimate)
    const addItem = useEstimateStore(state => state.addItem)
    const updateItemField = useEstimateStore(state => state.updateItemField)
    const user = useAppStore(state => state.user)

    const [businessProfile, setBusinessProfile] = useState<any>(null)
    const [catalogProducts, setCatalogProducts] = useState<Product[]>([])
    const [isListening, setIsListening] = useState(false)
    const [showCustomForm, setShowCustomForm] = useState(false)
    const [customName, setCustomName] = useState('')
    const [customPrice, setCustomPrice] = useState('')
    const [editingAmounts, setEditingAmounts] = useState<Record<string, string>>({})
    const [saving, setSaving] = useState(false)
    const [useVat, setUseVat] = useState(false)
    const [vatRate, setVatRate] = useState('')
    const [estimateNumber] = useState(() => Date.now().toString().slice(-6))
    const customNameRef = useRef<any>(null)
    const recognitionRef = useRef<any>(null)
    const previewRef = useRef<any>(null)
    const insets = useSafeAreaInsets()
    const bottomSpacer = 100 + insets.bottom + 64

    useEffect(() => {
        let mounted = true
        Promise.all([getProducts(), getProfile()]).then(([products, profile]) => {
            if (!mounted) return
            if (products) setCatalogProducts(products)
            if (profile) {
                setBusinessProfile(profile)
                const vatDefault = toNum(profile.default_vat, 0)
                setUseVat(vatDefault > 0)
                setVatRate(vatDefault > 0 ? String(vatDefault) : '')
            }
        }).catch(e => {
            console.error('Failed to load data', e)
        })
        return () => { mounted = false }
    }, [])

    useEffect(() => {
        if (showCustomForm) {
            const timer = setTimeout(() => customNameRef.current?.focus(), 100)
            return () => clearTimeout(timer)
        }
    }, [showCustomForm])

    useEffect(() => {
        return () => {
            recognitionRef.current?.removeListeners()
            recognitionRef.current?.abort()
        }
    }, [])

    const itemsTotal = lineItems.reduce((sum, item) => {
        return sum + toMoney(item.price) * toQty(item.qty)
    }, 0)

    const laborTotal = laborItems.reduce((sum, item) => {
        return sum + toMoney(item.amount)
    }, 0)

    const subtotal = itemsTotal + laborTotal
    const vatPercent = useVat ? toNum(vatRate, 0) : 0
    const vatAmount = vatPercent > 0 ? Math.round(subtotal * vatPercent) / 100 : 0
    const totalDue = subtotal + vatAmount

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

        setSaving(true)

        try {
            await addEstimate({
                client_name: clientName.trim(),
                line_items: lineItems,
                labor_items: laborItems,
                items_total: itemsTotal,
                labor_total: laborTotal,
                grand_total: subtotal,
                vat_rate: vatPercent,
                vat_amount: vatAmount,
                total_due: totalDue,
            }, user?.id)

            setSaving(false)
            Alert.alert('Saved', `Estimate saved! Total: ${money(totalDue)}`)
            clearEstimate()
        } catch (e) {
            console.error('Failed to save estimate', e)
            setSaving(false)
            Alert.alert('Error', 'Could not save the estimate. Please try again.')
        }
    }

    function handleExport() {
        if (!clientName.trim()) {
            Alert.alert('Missing Info', 'Please enter a client name')
            return
        }

        const exportData: ExportData = {
            businessName: businessProfile?.business_name,
            contact: businessProfile?.contact,
            clientName,
            lineItems,
            laborItems,
            itemsTotal,
            laborTotal,
            grandTotal: subtotal,
            vatRate: vatPercent,
            vatAmount,
        }

        showEstimateExportOptions(exportData, {
            onImage: async () => {
                await previewRef.current?.captureAndShare()
            },
        })
    }

    function processVoiceText(text: string) {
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

        const parts: string[] = []
        if (result.items.length > 0) {
            parts.push(`${result.items.length} item(s) added`)
        }
        if (result.laborAmount > 0) {
            parts.push(`${money(result.laborAmount)} labor added`)
        }
        if (result.unmatched.length > 0) {
            parts.push(`Couldn't match: ${result.unmatched.join(', ')}`)
        }

        if (parts.length > 0) {
            Alert.alert('Voice Result', parts.join('\n'))
        } else {
            Alert.alert('Voice Result', "I didn't catch any items. Try \"four PVC elbows\" or \"labor fifty\".")
        }
    }

    async function startListening() {
        if (isListening) {
            recognitionRef.current?.stop()
            return
        }

        if (!isSpeechRecognitionAvailable()) {
            Alert.alert('Not Available', 'Voice input works on Android and iOS devices.')
            return
        }

        const granted = await requestSpeechPermission()
        if (!granted) {
            Alert.alert('Permission Needed', 'Microphone access is required for voice input.')
            return
        }

        recognitionRef.current?.removeListeners()
        setIsListening(true)

        recognitionRef.current = startSpeechRecognition({
            onResult: (text) => {
                processVoiceText(text)
                setIsListening(false)
            },
            onError: (code) => {
                if (code === 'no-speech' || code === 'aborted') return
                setIsListening(false)
                Alert.alert('Error', 'Voice recognition failed. Please try again.')
            },
            onEnd: () => setIsListening(false),
        })
    }

    function getAmountDisplay(item: LineItem) {
        if (editingAmounts[item.id] !== undefined) {
            return editingAmounts[item.id]
        }
        const total = toMoney(item.price) * toQty(item.qty)
        return String(Number(total.toFixed(2)))
    }

    function handleAmountChange(itemId: string, text: string) {
        const cleaned = text.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
        setEditingAmounts(prev => ({ ...prev, [itemId]: cleaned }))
    }

    function handleAmountBlur(item: LineItem) {
        const text = editingAmounts[item.id]
        if (text === undefined) return

        const total = toNum(text, 0)
        const qty = toQty(item.qty)
        const newPrice = qty > 0 ? total / qty : 0

        if (isFinite(newPrice) && newPrice >= 0) {
            updateItemField(item.id, 'price', toMoney(newPrice))
        }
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
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => {
                        clearEstimate()
                        setEditingAmounts({})
                        setCustomName('')
                        setCustomPrice('')
                        setShowCustomForm(false)
                    }
                }
            ]
        )
    }

    return (
        <View style={styles.container}>
            <ScreenHeader>
                <Text style={styles.headerTitle}>New Estimate</Text>
                <Text style={styles.headerSub}>#{estimateNumber}</Text>
            </ScreenHeader>

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.body}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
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
                        returnKeyType="done"
                    />
                </View>

                {/* MATERIALS */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="box" size={16} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Materials</Text>
                        <Text style={styles.badge}>{lineItems.length}</Text>
                    </View>

                    <TouchableOpacity style={styles.addCustomToggle} onPress={() => setShowCustomForm(!showCustomForm)}>
                        <Feather name={showCustomForm ? "chevron-up" : "plus-circle"} size={16} color="#F5A623" />
                        <Text style={styles.addCustomText}>Add custom item</Text>
                    </TouchableOpacity>

                    {showCustomForm && (
                        <View style={styles.customForm}>
                            <TextInput
                                ref={customNameRef}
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
                                maxLength={10}
                            />
                            <TouchableOpacity style={styles.addCustomBtn} onPress={handleAddCustomItem}>
                                <Feather name="check" size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>
                    )}

                    {lineItems.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Feather name="package" size={28} color="#D1D5DB" />
                            <Text style={styles.emptyText}>No items added</Text>
                            <Text style={styles.emptySub}>Add from catalog or create custom</Text>
                        </View>
                    ) : (
                        lineItems.map(item => (
                            <View key={item.id} style={styles.itemCard}>
                                <View style={styles.itemTopRow}>
                                    <View style={styles.itemInfo}>
                                        {item.isCustom ? (
                                            <TextInput
                                                style={styles.itemNameInput}
                                                value={item.name}
                                                onChangeText={text => updateItemField(item.id, 'name', text)}
                                                placeholder="Item name"
                                                placeholderTextColor="#9CA3AF"
                                            />
                                        ) : (
                                            <>
                                                <Text style={styles.itemName} numberOfLines={2} ellipsizeMode="tail">{item.name}</Text>
                                                <Text style={styles.itemPrice}>
                                                    {money(toMoney(item.price))} / {item.unit}
                                                </Text>
                                            </>
                                        )}
                                    </View>
                                    <TouchableOpacity onPress={() => removeItem(item.id)} style={styles.deleteBtn}>
                                        <Feather name="trash-2" size={16} color="#EF4444" />
                                    </TouchableOpacity>
                                </View>

                                <View style={styles.itemBottomRow}>
                                    <View style={styles.qtyBox}>
                                        <TouchableOpacity
                                            style={styles.qtyBtn}
                                            onPress={() => updateQty(item.id, String(Math.max(1, toQty(item.qty) - 1)))}
                                        >
                                            <Feather name="minus" size={12} color="#6B7280" />
                                        </TouchableOpacity>
                                        <TextInput
                                            style={styles.qtyInput}
                                            keyboardType="numeric"
                                            value={String(item.qty ?? '')}
                                            onChangeText={qty => updateQty(item.id, qty)}
                                            maxLength={4}
                                        />
                                        <TouchableOpacity
                                            style={styles.qtyBtn}
                                            onPress={() => updateQty(item.id, String(toQty(item.qty) + 1))}
                                        >
                                            <Feather name="plus" size={12} color="#6B7280" />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.amountWrap}>
                                        <Text style={styles.amountLabel}>GHS</Text>
                                        <TextInput
                                            style={styles.amountInput}
                                            keyboardType="decimal-pad"
                                            value={getAmountDisplay(item)}
                                            onChangeText={text => handleAmountChange(item.id, text)}
                                            onBlur={() => handleAmountBlur(item)}
                                            maxLength={12}
                                        />
                                    </View>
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
                            <TextInput
                                style={styles.laborDescInput}
                                value={item.description}
                                onChangeText={text => updateLaborField(item.id, 'description', text)}
                                placeholder="Description"
                                placeholderTextColor="#9CA3AF"
                            />
                            <View style={styles.laborInputWrap}>
                                <Text style={styles.laborInputLabel}>GHS</Text>
                                <TextInput
                                    style={styles.laborInput}
                                    placeholder="0.00"
                                    placeholderTextColor="#9CA3AF"
                                    keyboardType="decimal-pad"
                                    value={String(item.amount ?? '')}
                                    onChangeText={amount => updateLabor(item.id, sanitizeAmountInput(amount))}
                                    maxLength={12}
                                />
                            </View>
                            <TouchableOpacity onPress={() => removeLabor(item.id)} style={styles.laborDelete}>
                                <Feather name="trash-2" size={14} color="#EF4444" />
                            </TouchableOpacity>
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
                        <Text style={styles.summaryValue} numberOfLines={1}>{money(itemsTotal)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>Labor</Text>
                        <Text style={styles.summaryValue} numberOfLines={1}>{money(laborTotal)}</Text>
                    </View>

                    <View style={styles.vatRow}>
                        <View style={styles.vatRowLeft}>
                            <Feather name="percent" size={14} color="#F5A623" />
                            <Text style={styles.vatLabel}>VAT</Text>
                            <Switch
                                value={useVat}
                                onValueChange={setUseVat}
                                trackColor={{ false: '#334155', true: '#F5A623' }}
                                thumbColor="#FFFFFF"
                                style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                            />
                            {useVat && (
                                <View style={styles.vatInputWrap}>
                                    <TextInput
                                        style={styles.vatInput}
                                        keyboardType="decimal-pad"
                                        value={vatRate}
                                        onChangeText={t => setVatRate(t.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1'))}
                                        maxLength={4}
                                    />
                                    <Text style={styles.vatPct}>%</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.summaryValue} numberOfLines={1}>{money(vatAmount)}</Text>
                    </View>

                    <View style={styles.divider} />
                    <View style={styles.summaryRow}>
                        <Text style={styles.totalLabel}>Total</Text>
                        <Text style={styles.totalValue} numberOfLines={1}>{money(totalDue)}</Text>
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

                <TouchableOpacity style={styles.pdfButton} onPress={handleExport}>
                    <Feather name="share-2" size={18} color="#F5A623" />
                    <Text style={styles.pdfButtonText}>Export Estimate</Text>
                </TouchableOpacity>

                <View style={{ height: bottomSpacer }} />
            </ScrollView>

            {/* FLOATING MIC */}
            <View pointerEvents="box-none" style={[styles.micWrapper, { bottom: 24 + insets.bottom + 56 }]}>
                <TouchableOpacity
                    style={styles.floatingMic}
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

            <EstimateImage
                ref={previewRef}
                data={{
                    businessName: businessProfile?.business_name,
                    contact: businessProfile?.contact,
                    clientName,
                    lineItems,
                    laborItems,
                    itemsTotal,
                    laborTotal,
                    grandTotal: subtotal,
                    vatRate: vatPercent,
                    vatAmount,
                }}
            />
        </View>
    )
}

function sanitizeAmountInput(value: string) {
    return value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6', position: 'relative' },

    header: {
        backgroundColor: '#1E3A5F',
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

    emptyBox: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 6,
    },
    emptyText: { fontSize: 14, color: '#6B7280', fontWeight: '600' },
    emptySub: { fontSize: 12, color: '#9CA3AF' },

    itemCard: {
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 10,
    },
    itemTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    itemBottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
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

    qtyBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 10,
        padding: 3,
    },
    qtyBtn: {
        width: 30,
        height: 30,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
    },
    qtyInput: {
        width: 36,
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '700',
        color: '#1E3A5F',
        padding: 0,
    },
    amountWrap: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#FDE68A',
        paddingHorizontal: 12,
        paddingVertical: 6,
        minHeight: 42,
        gap: 6,
    },
    amountLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#92400E',
    },
    amountInput: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
        color: '#1E3A5F',
        textAlign: 'right',
        paddingVertical: 4,
        paddingHorizontal: 0,
        minWidth: 0,
    },
    deleteBtn: {
        padding: 6,
        marginTop: 2,
    },

    laborRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
        gap: 8,
    },
    laborDescInput: {
        fontSize: 14,
        color: '#4B5563',
        fontWeight: '500',
        flex: 1,
        minWidth: 0,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        paddingVertical: 4,
    },
    laborInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FEF3C7',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#FDE68A',
        paddingHorizontal: 10,
        paddingVertical: 6,
        minHeight: 42,
        gap: 6,
        width: 116,
    },
    laborInputLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#92400E',
        textTransform: 'uppercase',
    },
    laborInput: {
        flex: 1,
        fontSize: 15,
        fontWeight: '700',
        color: '#1E3A5F',
        textAlign: 'right',
        paddingVertical: 4,
        paddingHorizontal: 0,
        minWidth: 0,
    },
    laborDelete: { padding: 6 },
    addLaborBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        alignSelf: 'flex-start',
    },
    addLaborText: { color: '#F5A623', fontWeight: '700', fontSize: 13 },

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
    vatRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    vatRowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    vatLabel: { color: '#94A3B8', fontSize: 13 },
    vatInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2D4E73',
        borderRadius: 8,
        paddingHorizontal: 8,
        marginLeft: 4,
    },
    vatInput: {
        width: 34,
        color: '#F5A623',
        fontWeight: '700',
        fontSize: 13,
        textAlign: 'right',
        paddingVertical: 4,
        paddingHorizontal: 0,
    },
    vatPct: { color: '#94A3B8', fontSize: 12 },
    divider: { height: 1, backgroundColor: '#2D4E73', marginVertical: 4 },
    totalLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
    totalValue: { color: '#F5A623', fontSize: 20, fontWeight: '800' },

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

    micWrapper: {
        position: 'absolute',
        right: 16,
        width: 60,
        height: 60,
        zIndex: 100,
    },
    floatingMic: {
        width: 60,
        height: 60,
        alignItems: 'center',
        justifyContent: 'center',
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
        bottom: 68,
        right: 0,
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