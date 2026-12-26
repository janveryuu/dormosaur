import { router } from 'expo-router'
import { useRef, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rise } from '@/design/motion'
import { useTheme } from '@/design/theme'
import { Panel, Press, T } from '@/ui'
import { ScanCard, Tile } from '@/ui/add-kit'
import { ChevronRight } from '@/ui/icons'
import { ClassChangeIcon, FileIcon, PasteIcon, PencilIcon, ScanIcon, TasksIcon } from '@/ui/icons/dormo-icons'

/** "+" sheet: a schedule first, by photo or any other way, then tasks and class changes. */
export default function Add() {
  const insets = useSafeAreaInsets()
  // Swap the sheet for the chosen screen in one step. The old "back, then push after 60 ms"
  // fired GO_BACK twice on a quick double tap, with nothing left to go back to.
  const leaving = useRef(false)
  const go = (href: Parameters<typeof router.replace>[0]) => {
    if (leaving.current) return
    leaving.current = true
    router.replace(href)
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: 30, paddingBottom: insets.bottom + 24, gap: 12 }}>
      <T v="title1" accessibilityRole="header" style={{ paddingHorizontal: 4, marginBottom: 4 }}>Add to your week</T>

      <Animated.View entering={rise(0)}>
        <ScanCard onPress={() => go({ pathname: '/scan', params: { src: 'library' } })} />
      </Animated.View>

      <Animated.View entering={rise(1)} style={{ flexDirection: 'row', gap: 12 }}>
        <Tile icon={<PasteIcon size={36} />} title="Paste text" onPress={() => go({ pathname: '/scan', params: { src: 'text' } })} />
        <Tile icon={<FileIcon size={36} />} title="Pick a file" onPress={() => go({ pathname: '/scan', params: { src: 'file' } })} />
        <Tile icon={<PencilIcon size={36} />} title="Type it in" onPress={() => go('/class')} />
      </Animated.View>

      <Animated.View entering={rise(2)} style={{ marginTop: 14, gap: 12 }}>
        <T v="title3" accessibilityRole="header" style={{ paddingHorizontal: 4 }}>Tasks and changes</T>
        <Panel>
          <Line icon={<TasksIcon size={36} />} title="New task" sub="Homework, quizzes and exams" onPress={() => go('/task')} />
          <Line icon={<ScanIcon size={36} />} title="Scan a syllabus" sub="Dormo finds every due date" onPress={() => go('/import-tasks')} />
          <Line icon={<ClassChangeIcon size={36} />} title="Change a class" sub="Moved, cancelled, new room" last onPress={() => go('/changes')} />
        </Panel>
      </Animated.View>
    </ScrollView>
  )
}

function Line({ icon, title, sub, last, onPress }: { icon: ReactNode; title: string; sub: string; last?: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Press onPress={onPress} scale={0.98} accessibilityLabel={`${title}. ${sub}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 18 }}>
      {icon}
      <View style={{ flex: 1, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 16, borderBottomWidth: last ? 0 : 1, borderColor: c.line }}>
        <View style={{ flex: 1, gap: 1 }}>
          <T v="headline">{title}</T>
          <T v="subhead" color={c.ink2}>{sub}</T>
        </View>
        <ChevronRight size={19} color={c.ink3} strokeWidth={2.6} />
      </View>
    </Press>
  )
}
