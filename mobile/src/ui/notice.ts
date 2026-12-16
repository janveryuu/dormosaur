import { Alert, Platform } from 'react-native'
export const notice: typeof Alert.alert = (title, message, buttons, options) => {
  if (Platform.OS !== 'web') return Alert.alert(title, message, buttons, options)
  const body = [title, message].filter(Boolean).join('\n')
  if (!buttons?.length) return window.alert(body)
  const actions = buttons.filter((b) => b.onPress)
  if (actions.length === 1) {
    if (window.confirm(body)) actions[0].onPress?.()
    return
  }
  const choice = window.prompt(body + '\n' + actions.map((b, i) => i + 1 + '. ' + b.text).join('\n'))
  if (choice) actions[Number(choice) - 1]?.onPress?.()
}
