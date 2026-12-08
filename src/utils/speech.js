import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition'

export async function requestSpeechPermission() {
    try {
        const perms = await ExpoSpeechRecognitionModule.getPermissionsAsync()
        if (perms.granted) return true
        const result = await ExpoSpeechRecognitionModule.requestPermissionsAsync()
        return result.granted
    } catch (e) {
        console.warn('Speech permission error', e)
        return false
    }
}

export function isSpeechRecognitionAvailable() {
    try {
        return ExpoSpeechRecognitionModule.isRecognitionAvailable()
    } catch (_e) {
        return false
    }
}

/**
 * Starts cross-platform speech recognition.
 *
 * @param {object} options
 * @param {(text: string) => void} [options.onResult]
 * @param {(code: string, message: string) => void} [options.onError]
 * @param {() => void} [options.onEnd]
 * @param {string} [options.lang]
 * @returns {{ stop: () => void, abort: () => void, removeListeners: () => void }}
 */
export function startSpeechRecognition({ onResult, onError, onEnd, lang = 'en-US' }) {
    const subs = []

    subs.push(ExpoSpeechRecognitionModule.addListener('result', (event) => {
        if (!event.isFinal) return
        const transcript = event.results?.[0]?.transcript
        if (transcript) onResult?.(transcript)
    }))

    subs.push(ExpoSpeechRecognitionModule.addListener('error', (event) => {
        onError?.(event.error, event.message)
    }))

    subs.push(ExpoSpeechRecognitionModule.addListener('end', () => {
        onEnd?.()
    }))

    try {
        ExpoSpeechRecognitionModule.start({
            lang,
            interimResults: false,
            continuous: false,
            maxAlternatives: 1,
            addsPunctuation: true,
        })
    } catch (e) {
        console.warn('Failed to start speech recognition', e)
        subs.forEach(sub => sub.remove())
        onError?.('unknown', 'Failed to start speech recognition')
    }

    return {
        stop: () => ExpoSpeechRecognitionModule.stop(),
        abort: () => ExpoSpeechRecognitionModule.abort(),
        removeListeners: () => subs.forEach(sub => sub.remove()),
    }
}
