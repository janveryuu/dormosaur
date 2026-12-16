"use no memo"
import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { loadSnapshot } from './data'
import { renderWidget } from './views'

/** Runs headless when Android adds, resizes or refreshes a widget (every 30 min), even with the app closed. */
export async function widgetTaskHandler({ widgetInfo, widgetAction, renderWidget: draw }: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return
  const snapshot = await loadSnapshot()
  draw(renderWidget(widgetInfo.widgetName, snapshot, widgetInfo.width, widgetInfo.height))
}
