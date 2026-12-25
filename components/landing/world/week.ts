/** Maya, the sample student in every app screen on the site, and her week. Names and rooms are made up. */
export type Klass = { code: string; title: string; days: number[]; from: number; to: number; when: string; room: string; block: string; soft: string; ink: string }

export const WEEK: Klass[] = [
  { code: 'MATH 101', title: 'Calculus I', days: [0, 2, 4], from: 8.5, to: 9.83, when: 'Mon Wed Fri, 8:30 AM', room: 'Sci Hall 204', block: '#7FA9F2', soft: '#DFEAFE', ink: '#16386E' },
  { code: 'CHEM 120', title: 'General Chemistry', days: [0, 2], from: 10.25, to: 12, when: 'Mon Wed, 10:15 AM', room: 'Lab B-12', block: '#69C792', soft: '#DDF3E6', ink: '#0B4A2B' },
  { code: 'ENG 205', title: 'Modern Literature', days: [1, 3], from: 9, to: 10.33, when: 'Tue Thu, 9:00 AM', room: 'Humanities 310', block: '#F391AB', soft: '#FCE3EA', ink: '#74203C' },
  { code: 'CS 150', title: 'Intro to Programming', days: [1, 3, 4], from: 13, to: 14.67, when: 'Tue Thu Fri, 1:00 PM', room: 'Tech Center 118', block: '#F6B25E', soft: '#FDEBD3', ink: '#713C07' },
  { code: 'PSY 110', title: 'Psychology 101', days: [0, 4], from: 15, to: 16.33, when: 'Mon Fri, 3:00 PM', room: 'West Wing 22', block: '#5FC4C6', soft: '#D9F2F2', ink: '#0E4A4C' },
]

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
export const MEETINGS = WEEK.flatMap((k, row) => k.days.map(day => ({ ...k, row, day }))).sort((a, b) => a.day - b.day || a.from - b.from)
