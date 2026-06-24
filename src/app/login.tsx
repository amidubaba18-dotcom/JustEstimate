import { useRouter } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import useAuthStore from '../stores/authStore'

export default function LoginScreen() {
    const router = useRouter()
    const signIn = useAuthStore(state => state.signIn)
    const signUp = useAuthStore(state => state.signUp)

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [isSignup, setIsSignup] = useState(false)
    const [loading, setLoading] = useState(false)

    async function handleSubmit() {
        if (!email || !password) {
            alert('Please enter email and password')
            return
        }

        setLoading(true)
        try {
            if (isSignup) {
                await signUp(email, password)
                alert('Account created! You are now logged in.')
            } else {
                await signIn(email, password)
            }
            router.replace('/(tabs)/catalog' as any)
        } catch (error: any) {
            alert(error.message || 'Something went wrong')
        }
        setLoading(false)
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>JustEstimate</Text>
            <Text style={styles.subtitle}>
                {isSignup ? 'Create your account' : 'Welcome back'}
            </Text>

            <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
            />
            <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#94A3B8"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />

            <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
                <Text style={styles.buttonText}>
                    {loading ? 'Please wait...' : isSignup ? 'Sign Up' : 'Log In'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setIsSignup(!isSignup)}>
                <Text style={styles.switchText}>
                    {isSignup ? 'Already have an account? Log In' : "Don't have an account? Sign Up"}
                </Text>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1E3A5F',
        justifyContent: 'center',
        padding: 24,
    },
    title: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
    subtitle: { fontSize: 16, color: '#F5A623', textAlign: 'center', marginTop: 8, marginBottom: 32 },
    input: {
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: 14,
        fontSize: 15,
        marginBottom: 12,
        color: '#1E3A5F',
    },
    button: {
        backgroundColor: '#F5A623',
        padding: 16,
        borderRadius: 8,
        alignItems: 'center',
        marginTop: 8,
    },
    buttonText: { color: '#1E3A5F', fontWeight: 'bold', fontSize: 16 },
    switchText: { color: '#FFFFFF', textAlign: 'center', marginTop: 20, fontSize: 14 },
})