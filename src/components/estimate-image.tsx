import * as Sharing from 'expo-sharing'
import { forwardRef, useImperativeHandle, useRef } from 'react'
import { Alert, Platform, StyleSheet, Text, View } from 'react-native'
import ViewShot from 'react-native-view-shot'

const PREVIEW_WIDTH = 380

function amount(value: any) {
    return 'GHS ' + Number(value || 0).toFixed(2)
}

const EstimateImage = forwardRef(function EstimateImage(props: any, ref) {
    const viewShotRef = useRef<any>(null)
    const data: any = props.data || {}

    useImperativeHandle(ref, () => ({
        async captureAndShare() {
            if (Platform.OS === 'web') {
                Alert.alert('Not Available', 'Use PDF export for printing on the web.')
                return
            }
            try {
                const uri = await viewShotRef.current?.capture()
                if (!uri) {
                    alert('Could not generate image. Try again.')
                    return
                }
                if (await Sharing.isAvailableAsync()) {
                    await Sharing.shareAsync(uri, {
                        mimeType: 'image/png',
                        dialogTitle: `Estimate for ${data.clientName || 'Client'}`,
                    })
                } else {
                    alert('Sharing is not available on this device')
                }
            } catch (err) {
                console.log('Image export error:', err)
                alert('Could not generate image. Try again.')
            }
        },
    }))

    const lineItems: any[] = data.lineItems || []
    const laborItems: any[] = data.laborItems || []
    const itemsTotal = Number(data.itemsTotal ?? lineItems.reduce((sum: number, it: any) =>
        sum + Number(it.price) * Number(it.qty || 1), 0))
    const laborTotal = Number(data.laborTotal ?? laborItems.reduce((sum: number, it: any) =>
        sum + Number(it.amount || 0), 0))
    const vat = Number(data.vatAmount) || 0
    const vatRate = Number(data.vatRate) || 0
    const grandTotal = Number(data.grandTotal ?? itemsTotal + laborTotal) + vat
    const activeLabor: any[] = laborItems.filter((it: any) => Number(it.amount) > 0)

    const idSuffix = String(data.id || data.estimateId || Date.now()).slice(-6).toUpperCase()
    const estimateId = data.estimateId || 'EST-' + idSuffix
    const date = data.date || new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })

    return (
        <View style={styles.offscreen} pointerEvents="none">
            <ViewShot
                ref={viewShotRef}
                style={styles.shot}
                options={{
                    format: 'png',
                    quality: 1,
                    result: 'tmpfile',
                    width: PREVIEW_WIDTH * 2,
                }}
            >
                <View style={styles.preview}>
                    <View style={styles.banner}>
                        <View style={styles.bannerLeft}>
                            <Text style={styles.bizName}>{data.businessName || 'Your Business'}</Text>
                            {data.contact ? <Text style={styles.bizContact}>{data.contact}</Text> : null}
                        </View>
                        <View style={styles.bannerRight}>
                            <Text style={styles.docType}>Estimate</Text>
                            <Text style={styles.docId}>{estimateId}</Text>
                            <Text style={styles.docDate}>{date}</Text>
                        </View>
                    </View>

                    <View style={styles.clientBlock}>
                        <Text style={styles.clientLabel}>Prepared For</Text>
                        <Text style={styles.clientName}>{data.clientName}</Text>
                    </View>

                    <Text style={styles.sectionTitle}>Line Items</Text>
                    {lineItems.length === 0 ? (
                        <Text style={styles.empty}>No items</Text>
                    ) : (
                        lineItems.map((item: any, i: number) => {
                            const qty = Number(item.qty || 1)
                            const price = Number(item.price || 0)
                            return (
                                <View key={item.id || i} style={[styles.itemRow, { backgroundColor: i % 2 === 0 ? '#ffffff' : '#F8FAFC' }]}>
                                    <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                                    <Text style={styles.itemQty}>{qty} x {amount(price)}</Text>
                                    <Text style={styles.itemAmt}>{amount(qty * price)}</Text>
                                </View>
                            )
                        })
                    )}

                    {activeLabor.length > 0 ? (
                        <>
                            <Text style={[styles.sectionTitle, styles.laborTitle]}>Labor</Text>
                            {activeLabor.map((item: any, i: number) => (
                                <View key={item.id || 'labor_' + i} style={styles.laborRow}>
                                    <Text style={styles.itemName} numberOfLines={1}>{item.description}</Text>
                                    <Text style={styles.itemAmt}>{amount(item.amount)}</Text>
                                </View>
                            ))}
                        </>
                    ) : null}

                    <View style={styles.totalsBox}>
                        <View style={styles.tRow}>
                            <Text style={styles.tLabel}>Materials</Text>
                            <Text style={styles.tVal}>{amount(itemsTotal)}</Text>
                        </View>
                        {activeLabor.length > 0 ? (
                            <View style={styles.tRow}>
                                <Text style={styles.tLabel}>Labor</Text>
                                <Text style={styles.tVal}>{amount(laborTotal)}</Text>
                            </View>
                        ) : null}
                        {vat > 0 ? (
                            <View style={styles.tRow}>
                                <Text style={styles.tLabel}>VAT ({vatRate}%)</Text>
                                <Text style={styles.tVal}>{amount(vat)}</Text>
                            </View>
                        ) : null}
                        <View style={styles.tGrand}>
                            <Text style={styles.tGrandLabel}>Total Due</Text>
                            <Text style={styles.tGrandVal}>{amount(grandTotal)}</Text>
                        </View>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerNote}>Thank you for your business.</Text>
                        <Text style={styles.footerBrand}>Powered by <Text style={styles.footerBrandSpan}>EstimatePro</Text></Text>
                    </View>
                </View>
            </ViewShot>
        </View>
    )
})

const styles = StyleSheet.create({
    offscreen: {
        position: 'absolute',
        top: 0,
        left: -10000,
    },
    shot: {
        width: PREVIEW_WIDTH,
        backgroundColor: '#FFFFFF',
    },
    preview: {
        width: PREVIEW_WIDTH,
        backgroundColor: '#FFFFFF',
        padding: 16,
    },
    banner: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        backgroundColor: '#1E3A5F',
        borderRadius: 12,
        padding: 18,
        marginBottom: 14,
    },
    bannerLeft: { flex: 1, paddingRight: 10 },
    bannerRight: { alignItems: 'flex-end' },
    bizName: {
        fontSize: 20,
        fontWeight: '800',
        color: '#F5A623',
        letterSpacing: -0.4,
    },
    bizContact: {
        fontSize: 10,
        color: '#94A3B8',
        marginTop: 4,
    },
    docType: {
        fontSize: 8,
        fontWeight: '700',
        letterSpacing: 1.5,
        textTransform: 'uppercase',
        color: '#94A3B8',
        marginBottom: 2,
    },
    docId: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
        fontFamily: 'monospace',
    },
    docDate: {
        fontSize: 10,
        color: '#CBD5E1',
        marginTop: 4,
    },
    clientBlock: {
        backgroundColor: '#F8FAFC',
        borderLeftWidth: 4,
        borderLeftColor: '#F5A623',
        borderRadius: 0,
        borderTopRightRadius: 10,
        borderBottomRightRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginBottom: 14,
    },
    clientLabel: {
        fontSize: 8,
        fontWeight: '700',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        color: '#94A3B8',
        marginBottom: 3,
    },
    clientName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1E3A5F',
    },
    sectionTitle: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        color: '#64748B',
        marginBottom: 6,
    },
    laborTitle: { marginTop: 10 },
    empty: {
        textAlign: 'center',
        color: '#94A3B8',
        paddingVertical: 16,
        fontSize: 12,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 9,
        paddingHorizontal: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    laborRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 9,
        paddingHorizontal: 10,
        backgroundColor: '#FFFBEB',
        borderBottomWidth: 1,
        borderBottomColor: '#FDE68A',
    },
    itemName: {
        flex: 1,
        minWidth: 0,
        fontSize: 11,
        fontWeight: '600',
        color: '#1E293B',
    },
    itemQty: {
        fontSize: 10,
        color: '#64748B',
        marginHorizontal: 8,
    },
    itemAmt: {
        fontSize: 11,
        fontWeight: '700',
        color: '#1E3A5F',
        width: 82,
        textAlign: 'right',
    },
    totalsBox: {
        alignSelf: 'flex-end',
        width: 240,
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        padding: 14,
        marginTop: 12,
    },
    tRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 3,
    },
    tLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
    tVal: { fontSize: 11, color: '#1E3A5F', fontWeight: '700' },
    tGrand: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 8,
        paddingTop: 10,
        borderTopWidth: 2,
        borderTopColor: '#1E3A5F',
    },
    tGrandLabel: {
        fontSize: 11,
        fontWeight: '800',
        color: '#1E3A5F',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    tGrandVal: {
        fontSize: 17,
        fontWeight: '900',
        color: '#F5A623',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 14,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
    },
    footerNote: { fontSize: 9, color: '#94A3B8', fontStyle: 'italic' },
    footerBrand: { fontSize: 9, fontWeight: '700', color: '#CBD5E1' },
    footerBrandSpan: { color: '#F5A623' },
})

export default EstimateImage
