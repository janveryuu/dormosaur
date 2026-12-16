import 'expo-router/entry'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { Platform } from 'react-native'

// Home-screen widgets: only in a real Android build. Expo Go has no widget native module.
if (Platform.OS === 'android' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  const { registerWidgetTaskHandler } = require('react-native-android-widget')
  const { widgetTaskHandler } = require('./src/widgets/task-handler')
  registerWidgetTaskHandler(widgetTaskHandler)
}
