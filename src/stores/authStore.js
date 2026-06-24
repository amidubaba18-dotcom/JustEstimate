import { create } from 'zustand'
import { supabase } from '../services/supabase'

const useAuthStore = create((set) => ({
    user: null,
    loading: true,

    setUser: (user) => set({ user, loading: false }),

    signUp: async (email, password) => {
        const { data, error } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        set({ user: data.user })
        return data
    },

    signIn: async (email, password) => {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        set({ user: data.user })
        return data
    },

    signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null })
    },

    checkSession: async () => {
        const { data } = await supabase.auth.getSession()
        set({ user: data.session?.user || null, loading: false })
    },
}))

export default useAuthStore