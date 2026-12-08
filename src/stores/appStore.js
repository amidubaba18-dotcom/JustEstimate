import { create } from 'zustand'
import { getDeviceId } from '../services/localStore'

const useAppStore = create((set) => ({
    user: null,
    loading: true,

    initDevice: async () => {
        const id = await getDeviceId()
        set({ user: { id }, loading: false })
    },
}))

export default useAppStore
