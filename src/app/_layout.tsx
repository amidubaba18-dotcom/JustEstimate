import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import useAppStore from '../stores/appStore'

export default function RootLayout() {
    const loading = useAppStore(state => state.loading)
    const initDevice = useAppStore(state => state.initDevice)

    useEffect(() => {
        initDevice()
    }, [initDevice])

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1E3A5F' }}>
                <ActivityIndicator size="large" color="#F5A623" />
            </View>
        )
    }

    return (
        <SafeAreaProvider>
            <Stack screenOptions={{ headerShown: false }} />
        </SafeAreaProvider>
    )
}
