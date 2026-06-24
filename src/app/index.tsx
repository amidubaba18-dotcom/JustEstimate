import { useRouter } from 'expo-router'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'


export default function HomeScreen() {
  const router = useRouter()

  return (
    <View style={styles.container}>
      <Text style={styles.title}>JustEstimate</Text>
      <Text style={styles.subtitle}>Professional estimates in seconds</Text>

      <View style={styles.logo} />

      {/* Button */}
      <TouchableOpacity
        style={styles.button}
        onPress={() => router.push('/(tabs)/catalog' as any)}
      >
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>

      <Text style={styles.name}>Amidu Iddrisu Baba</Text>
    </View>
  )
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E3A5F',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 16,
    color: '#F5A623',
    marginTop: 8,
  },
  logo: {
    width: 100,
    height: 100,
    backgroundColor: '#F5A623',
    borderRadius: 20,
    marginVertical: 40,
  },
  button: {
    backgroundColor: '#F5A623',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 8,
    marginTop: 20,
  },
  buttonText: {
    color: '#1E3A5F',
    fontWeight: 'bold',
    fontSize: 16,
  },
  name: {
    position: 'absolute',
    bottom: 40,
    color: '#FFFFFF',
    fontSize: 12,
  },
})