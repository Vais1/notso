<script setup lang="ts">
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { IconXFilled } from '@tabler/icons-vue'
import IconAction from '@/components/ui/IconAction.vue'
import { shortcutLabel } from '@/lib/editor/toolbar'

const open = defineModel<boolean>({ required: true })

const groups = [
  { title: 'Anywhere', rows: [['New note', 'N'], ['Search notes', '/'], ['Show shortcuts', '?'], ['Save and close', 'Esc']] },
  {
    title: 'Writing',
    rows: [
      ['Bold', shortcutLabel('Mod+B')],
      ['Italic', shortcutLabel('Mod+I')],
      ['Underline', shortcutLabel('Mod+U')],
      ['Add a link', shortcutLabel('Mod+K')],
      ['Save now', shortcutLabel('Mod+S')],
      ['Insert a block', '/'],
    ],
  },
  { title: 'Markdown as you type', rows: [['Heading', '# then space'], ['Bulleted list', '- then space'], ['Checklist', '[ ] then space'], ['Quote', '> then space'], ['Code block', '``` then enter']] },
] as const
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <DialogContent class="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-card p-6 shadow-floating outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
        <div class="mb-5 flex items-start justify-between gap-4">
          <div>
            <DialogTitle class="font-display text-xl font-medium tracking-[-0.02em]">Keyboard shortcuts</DialogTitle>
            <DialogDescription class="mt-1 text-muted-foreground">Everything here also works with the mouse.</DialogDescription>
          </div>
          <IconAction label="Close" @click="open = false"><IconXFilled aria-hidden="true" /></IconAction>
        </div>
        <div class="flex flex-col gap-5">
          <section v-for="g in groups" :key="g.title">
            <h3 class="mb-1.5 text-[0.8125rem] font-medium text-muted-foreground">{{ g.title }}</h3>
            <dl class="divide-y divide-border/60">
              <div v-for="[label, keys] in g.rows" :key="label" class="flex items-center justify-between py-2">
                <dt>{{ label }}</dt>
                <dd><kbd class="rounded-md border bg-muted px-2 py-0.5 text-[0.8125rem] text-muted-foreground">{{ keys }}</kbd></dd>
              </div>
            </dl>
          </section>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
