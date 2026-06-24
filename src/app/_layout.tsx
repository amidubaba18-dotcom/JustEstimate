import { Stack, useRouter, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { supabase } from '../services/supabase'
import useAuthStore from '../stores/authStore'
import { Tabs } from "expo-router";

export default function RootLayout() {
    const router = useRouter()
    const segments = useSegments()
    const user = useAuthStore(state => state.user)
    const loading = useAuthStore(state => state.loading)
    const checkSession = useAuthStore(state => state.checkSession)
    const setUser = useAuthStore(state => state.setUser)

    useEffect(() => {
        checkSession()

        // Listen for login/logout changes
        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null)
        })

        return () => listener.subscription.unsubscribe()
    }, [])

    useEffect(() => {
        if (loading) return

        const inAuthGroup = segments[0] === 'login'

        if (!user && !inAuthGroup) {
            router.replace('/login' as any)
        } else if (user && inAuthGroup) {
            router.replace('/(tabs)/catalog' as any)
        }
    }, [user, loading, segments])

    useEffect(() => {
        if (loading) return

        console.log('Current segments:', segments)

        const inAuthGroup = segments[0] === 'login'

        if (!user && !inAuthGroup) {
            router.replace('/login' as any)
        } else if (user && inAuthGroup) {
            router.replace('/(tabs)/catalog' as any)
        }
    }, [user, loading, segments])

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1E3A5F' }}>
                <ActivityIndicator size="large" color="#F5A623" />
            </View>
        )
    }

    return <Stack screenOptions={{ headerShown: false }} />
}