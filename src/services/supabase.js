
import { createClient } from '@supabase/supabase-js'
import 'react-native-url-polyfill/auto'

const supabaseUrl = 'https://fyokhgtznajksqmyoctn.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ5b2toZ3R6bmFqa3NxbXlvY3RuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4ODk0MzUsImV4cCI6MjA5NzQ2NTQzNX0.3OwU4Cc9-7ooK4xj0AZQ3kTunb2r4Uvgr_4OET9wWtA'

// Safe storage that only works in the browser, avoids crashing during web SSR
const ExpoWebStorage = {
    getItem: (key) => {
        if (typeof window === 'undefined') return Promise.resolve(null)
        return Promise.resolve(window.localStorage.getItem(key))
    },
    setItem: (key, value) => {
        if (typeof window === 'undefined') return Promise.resolve()
        window.localStorage.setItem(key, value)
        return Promise.resolve()
    },
    removeItem: (key) => {
        if (typeof window === 'undefined') return Promise.resolve()
        window.localStorage.removeItem(key)
        return Promise.resolve()
    },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: ExpoWebStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
})