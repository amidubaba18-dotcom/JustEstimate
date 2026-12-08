import { Feather } from '@expo/vector-icons'
import { Tabs, usePathname, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { BackHandler, Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const TAB_BAR_CONTENT_HEIGHT = 56

export default function TabLayout() {
    const router = useRouter()
    const pathname = usePathname()
    const insets = useSafeAreaInsets()
    const isAndroid = Platform.OS === 'android'
    const tabBarBottomPadding = isAndroid
        ? Math.max(insets.bottom, 10) + 6
        : Math.max(insets.bottom, 20)
    const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + tabBarBottomPadding

    useEffect(() => {
        if (Platform.OS === 'web') return

        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (pathname.includes('catalog')) return false
            router.navigate('/(tabs)/catalog')
            return true
        })

        return () => sub.remove()
    }, [pathname, router])

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: '#1E3A5F',
                    borderTopColor: '#2D4E73',
                    borderTopWidth: 1,
                    height: tabBarHeight,
                    paddingBottom: tabBarBottomPadding,
                    paddingTop: 8,
                    elevation: 8,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 4,
                },
                tabBarActiveTintColor: '#F5A623',
                tabBarInactiveTintColor: '#94A3B8',
                tabBarLabelStyle: {
                    fontSize: 11,
                    fontWeight: '600',
                    marginTop: 2,
                },
                tabBarIconStyle: {
                    marginBottom: -5,
                },
            }}
        >
            <Tabs.Screen
                name="catalog/index"
                options={{
                    tabBarLabel: 'Home',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="home" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="estimate/index"
                options={{
                    tabBarLabel: 'Estimates',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="file-text" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="history/index"
                options={{
                    tabBarLabel: 'History',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="clock" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="settings/index"
                options={{
                    tabBarLabel: 'More',
                    tabBarIcon: ({ color, size }) => (
                        <Feather name="grid" size={size} color={color} />
                    ),
                }}
            />
        </Tabs>
    )
}