import type { Component } from 'vue'
import {
  IconLayoutColumnsFilled,
  IconLayoutDashboardFilled,
  IconLayoutGridFilled,
  IconLayoutKanbanFilled,
  IconLayoutListFilled,
  IconTableFilled,
} from '@tabler/icons-vue'

export const LAYOUT_IDS = ['split', 'cards', 'bento', 'board', 'table', 'list'] as const
export type LayoutId = (typeof LAYOUT_IDS)[number]

export const LAYOUTS: { id: LayoutId; label: string; hint: string; icon: Component }[] = [
  { id: 'split', label: 'Split', hint: 'Notes on the left, writing on the right', icon: IconLayoutColumnsFilled },
  { id: 'cards', label: 'Cards', hint: 'Little notes in a grid', icon: IconLayoutGridFilled },
  { id: 'bento', label: 'Bento', hint: 'Tiles sized by importance', icon: IconLayoutDashboardFilled },
  { id: 'board', label: 'Board', hint: 'Columns grouped by colour', icon: IconLayoutKanbanFilled },
  { id: 'table', label: 'Table', hint: 'Rows with every detail', icon: IconTableFilled },
  { id: 'list', label: 'List', hint: 'One note per row', icon: IconLayoutListFilled },
]
