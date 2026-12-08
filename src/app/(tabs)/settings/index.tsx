import { Feather } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { ScreenHeader } from '../../../components/screen-header'
import { deleteAllEstimates, getEstimates, getProducts, getProfile, restoreDefaultCatalog, saveProfile } from '../../../services/localStore'

export default function SettingsScreen() {
    const [businessName, setBusinessName] = useState('')
    const [contact, setContact] = useState('')
    const [defaultVat, setDefaultVat] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [estimateCount, setEstimateCount] = useState(0)
    const [productCount, setProductCount] = useState(0)
    const [isEditing, setIsEditing] = useState(false)

    useEffect(() => {
        loadSettings()
    }, [])

    async function loadSettings() {
        const [profile, estimates, products] = await Promise.all([getProfile(), getEstimates(), getProducts()])
        setBusinessName(profile?.business_name || '')
        setContact(profile?.contact || '')
        setDefaultVat(profile?.default_vat ? String(profile.default_vat) : '')
        setEstimateCount(estimates.length)
        setProductCount(products.length)
        setLoading(false)
    }

    async function handleSave() {
        setSaving(true)

        const payload = {
            business_name: businessName.trim(),
            contact: contact.trim(),
            default_vat: Number(defaultVat) || 0,
        }

        await saveProfile(payload)

        setSaving(false)
        Alert.alert('Saved', 'Settings saved successfully!')
        setIsEditing(false)
    }

    function handleCancel() {
        loadSettings()
        setIsEditing(false)
    }

    function handleRestoreCatalog() {
        Alert.alert(
            'Restore default catalog?',
            'All custom products and edits will be replaced with the default plumber catalog. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Restore',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const seeded = await restoreDefaultCatalog()
                            setProductCount(seeded.length)
                            Alert.alert('Restored', `Default catalog restored (${seeded.length} products).`)
                        } catch (e) {
                            console.error('Failed to restore catalog', e)
                            Alert.alert('Error', 'Could not restore the default catalog.')
                        }
                    }
                },
            ],
        )
    }

    function handleDeleteAllEstimates() {
        Alert.alert(
            'Delete all estimates?',
            'Every saved estimate will be permanently removed from this device. This cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete All',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteAllEstimates()
                            setEstimateCount(0)
                            Alert.alert('Deleted', 'All estimates have been removed.')
                        } catch (e) {
                            console.error('Failed to delete estimates', e)
                            Alert.alert('Error', 'Could not delete estimates.')
                        }
                    }
                },
            ],
        )
    }

    if (loading) {
        return (
            <View style={styles.container}>
                <ScreenHeader>
                    <Text style={styles.headerTitle}>Settings</Text>
                </ScreenHeader>
                <View style={styles.loadingBox}>
                    <Feather name="loader" size={24} color="#1E3A5F" />
                    <Text style={styles.loadingText}>Loading...</Text>
                </View>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            <ScreenHeader>
                <Text style={styles.headerTitle}>Settings</Text>
            </ScreenHeader>

            <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

                {/* User Card */}
                <View style={styles.userCard}>
                    <View style={styles.userAvatar}>
                        <Text style={styles.userAvatarText}>
                            {(businessName || 'E').charAt(0).toUpperCase()}
                        </Text>
                    </View>
                    <View style={styles.userInfo}>
                        <Text style={styles.userName} numberOfLines={1}>
                            {businessName || 'Your Business'}
                        </Text>
                        <Text style={styles.userEmail} numberOfLines={1}>
                            Stored on this device
                        </Text>
                    </View>
                </View>

                {/* Quick Stats */}
                <View style={styles.statsRow}>
                    <View style={styles.statBox}>
                        <Feather name="file-text" size={18} color="#F5A623" />
                        <Text style={styles.statValue}>{estimateCount}</Text>
                        <Text style={styles.statLabel}>Estimates</Text>
                    </View>
                    <View style={styles.statBox}>
                        <Feather name="box" size={18} color="#1E3A5F" />
                        <Text style={styles.statValue}>{productCount}</Text>
                        <Text style={styles.statLabel}>Products</Text>
                    </View>
                </View>

                {/* Business Profile */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="briefcase" size={14} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Business Profile</Text>
                        {!isEditing && (
                            <TouchableOpacity style={styles.editMiniBtn} onPress={() => setIsEditing(true)}>
                                <Feather name="edit-2" size={14} color="#F5A623" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {isEditing ? (
                        // ── EDIT MODE ──
                        <>
                            <Text style={styles.label}>Business Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Chief Plumber Services"
                                placeholderTextColor="#9CA3AF"
                                value={businessName}
                                onChangeText={setBusinessName}
                                autoFocus
                            />

                            <Text style={styles.label}>Phone / Email</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. +233 24 123 4567"
                                placeholderTextColor="#9CA3AF"
                                value={contact}
                                onChangeText={setContact}
                                keyboardType="email-address"
                            />

                            <Text style={styles.label}>Default VAT (%)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. 15"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="numeric"
                                value={defaultVat}
                                onChangeText={setDefaultVat}
                            />

                            <View style={styles.editActions}>
                                <TouchableOpacity
                                    style={styles.saveButton}
                                    onPress={handleSave}
                                    disabled={saving}
                                >
                                    <Feather name="check" size={18} color="#1E3A5F" />
                                    <Text style={styles.saveButtonText}>
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
                                    <Feather name="x" size={18} color="#6B7280" />
                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                </TouchableOpacity>
                            </View>
                        </>
                    ) : (
                        // ── VIEW MODE ──
                        <View style={styles.profileView}>
                            <View style={styles.profileRow}>
                                <Feather name="briefcase" size={14} color="#9CA3AF" />
                                <View style={styles.profileCol}>
                                    <Text style={styles.profileLabel}>Business Name</Text>
                                    <Text style={styles.profileValue}>{businessName || '—'}</Text>
                                </View>
                            </View>
                            <View style={styles.profileRow}>
                                <Feather name="phone" size={14} color="#9CA3AF" />
                                <View style={styles.profileCol}>
                                    <Text style={styles.profileLabel}>Contact</Text>
                                    <Text style={styles.profileValue}>{contact || '—'}</Text>
                                </View>
                            </View>
                            <View style={styles.profileRow}>
                                <Feather name="percent" size={14} color="#9CA3AF" />
                                <View style={styles.profileCol}>
                                    <Text style={styles.profileLabel}>Default VAT</Text>
                                    <Text style={styles.profileValue}>{defaultVat ? defaultVat + '%' : '—'}</Text>
                                </View>
                            </View>
                        </View>
                    )}
                </View>

                {/* Data Management */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Feather name="database" size={14} color="#1E3A5F" />
                        <Text style={styles.sectionTitle}>Data Management</Text>
                    </View>
                    <TouchableOpacity style={styles.dangerButton} onPress={handleRestoreCatalog}>
                        <Feather name="rotate-ccw" size={16} color="#1E3A5F" />
                        <View style={styles.dangerTextWrap}>
                            <Text style={styles.dangerTitle}>Restore default catalog</Text>
                            <Text style={styles.dangerSub}>Replace products with the default plumber catalog</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.dangerButton} onPress={handleDeleteAllEstimates}>
                        <Feather name="trash-2" size={16} color="#EF4444" />
                        <View style={styles.dangerTextWrap}>
                            <Text style={[styles.dangerTitle, { color: '#EF4444' }]}>Delete all estimates</Text>
                            <Text style={styles.dangerSub}>Permanently remove every saved estimate</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>EstimatePro v1.0</Text>
                    <Text style={styles.footerSub}>Built for contractors in Ghana</Text>
                </View>

                <View style={{ height: 20 }} />
            </ScrollView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F3F4F6' },

    headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },

    loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingText: { fontSize: 14, color: '#6B7280' },

    body: { padding: 12, gap: 10 },

    // User Card
    userCard: {
        backgroundColor: '#1E3A5F',
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    userAvatar: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#F5A623',
        alignItems: 'center',
        justifyContent: 'center',
    },
    userAvatarText: { fontSize: 20, fontWeight: '800', color: '#1E3A5F' },
    userInfo: { flex: 1, minWidth: 0 },
    userName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
    userEmail: { fontSize: 12, color: '#94A3B8', marginTop: 2 },

    // Stats
    statsRow: { flexDirection: 'row', gap: 10 },
    statBox: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 14,
        alignItems: 'center',
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    statValue: { fontSize: 20, fontWeight: '800', color: '#1E3A5F' },
    statLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },

    // Section
    section: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 14,
        gap: 10,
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
        marginBottom: 4,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E3A5F',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        flex: 1,
    },
    editMiniBtn: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: '#FEF3C7',
        alignItems: 'center',
        justifyContent: 'center',
    },

    // View Mode
    profileView: { gap: 12, paddingTop: 4 },
    profileRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        paddingVertical: 6,
    },
    profileCol: { flex: 1 },
    profileLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '500', textTransform: 'uppercase', letterSpacing: 0.5 },
    profileValue: { fontSize: 14, color: '#1E3A5F', fontWeight: '600', marginTop: 2 },

    // Edit Mode
    label: { fontSize: 12, color: '#6B7280', fontWeight: '600', marginTop: 4 },
    input: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 10,
        padding: 10,
        fontSize: 14,
        color: '#1E3A5F',
        backgroundColor: '#FAFAFA',
    },
    editActions: { gap: 8, marginTop: 6 },
    saveButton: {
        backgroundColor: '#F5A623',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    saveButtonText: { color: '#1E3A5F', fontWeight: '700', fontSize: 15 },
    cancelButton: {
        backgroundColor: '#F3F4F6',
        padding: 14,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    cancelButtonText: { color: '#6B7280', fontWeight: '700', fontSize: 15 },

    // Data Management
    dangerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 12,
        borderRadius: 12,
        backgroundColor: '#FAFAFA',
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    dangerTextWrap: { flex: 1, minWidth: 0 },
    dangerTitle: { fontSize: 13, fontWeight: '700', color: '#1E3A5F' },
    dangerSub: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },

    // Footer
    footer: {
        alignItems: 'center',
        paddingVertical: 16,
        gap: 4,
    },
    footerText: { fontSize: 12, color: '#9CA3AF', fontWeight: '600' },
    footerSub: { fontSize: 11, color: '#D1D5DB' },
})