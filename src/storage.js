// file:// storage can be unavailable in restricted browser profiles.
const session = new Map()
export const storage = {
  getItem(key) {
    try {
      return localStorage.getItem(key) ?? session.get(key)
    } catch {
      return session.get(key)
    }
  },
  setItem(key, data) {
    session.set(key, data)
    try {
      localStorage.setItem(key, data)
    } catch {
      console.warn('Browser storage unavailable. Progress will last for this session.')
    }
  },
}
