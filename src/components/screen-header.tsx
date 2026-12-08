import { ReactNode } from 'react'
import { StyleSheet, ViewStyle } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

type ScreenHeaderProps = {
    children: ReactNode
    style?: ViewStyle
}

export function ScreenHeader({ children, style }: ScreenHeaderProps) {
    return (
        <SafeAreaView edges={['top']} style={[styles.header, style]}>
            {children}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    header: {
        backgroundColor: '#1E3A5F',
        paddingBottom: 16,
        paddingHorizontal: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
})
