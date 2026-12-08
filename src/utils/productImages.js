import * as ImagePicker from 'expo-image-picker'

export async function pickProductImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!permission.granted) {
        return { error: 'Photo library access is required to add a product image.' }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
    })

    if (result.canceled || !result.assets?.[0]) {
        return { cancelled: true }
    }

    return { uri: result.assets[0].uri }
}
