import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

/** True while the on-screen keyboard is up, when the home bar no longer needs room. */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(() => Keyboard.isVisible())
  useEffect(() => {
    const ios = Platform.OS === 'ios'
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true)),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false)),
    ]
    return () => subs.forEach(s => s.remove())
  }, [])
  return open
}
