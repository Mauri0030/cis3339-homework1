import { reactive } from 'vue'

export function useAction() {
  const state = reactive({ pending: false, error: '', success: '' })

  async function run(operation) {
    if (state.pending) return
    Object.assign(state, { pending: true, error: '', success: '' })
    try {
      await operation()
    } catch (error) {
      state.error = error.message
    } finally {
      state.pending = false
    }
  }

  return { state, run }
}
