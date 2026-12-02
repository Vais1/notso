<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { onClickOutside } from '@vueuse/core'
import { IconCheckFilled, IconListCheckFilled, IconPin, IconPinFilled } from '@tabler/icons-vue'
import { EMPTY_DOC, type TipTapDoc } from '@shared/doc'
import type { Note } from '@shared/note'
import NoteColorPicker from '@/components/editor/NoteColorPicker.vue'
import NoteSurface from '@/components/editor/NoteSurface.vue'
import SaveStatus from '@/components/editor/SaveStatus.vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import Collapse from '@/components/ui/Collapse.vue'
import IconAction from '@/components/ui/IconAction.vue'
import { useNoteSession, type NoteSession } from '@/composables/useNoteSession'

const emit = defineEmits<{ saved: [note: Note]; removed: [id: string] }>()

const CHECKLIST: TipTapDoc = {
  type: 'doc',
  content: [{ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }] }],
}

const root = ref<HTMLElement>()
const surface = ref<InstanceType<typeof NoteSurface>>()
const open = ref(false)
const closing = ref(false)
const session = shallowRef<NoteSession>()

/** The editor is always mounted, so opening only animates what is already there: no remount, no jump. */
async function begin(kind: 'note' | 'checklist' = 'note') {
  if (open.value) return
  session.value?.dispose()
  session.value = useNoteSession({ onSaved: (n) => emit('saved', n), onRemoved: (id) => emit('removed', id) })
  surface.value?.replace({ title: '', content: kind === 'checklist' ? CHECKLIST : EMPTY_DOC })
  open.value = true
  await nextTick()
  surface.value?.focusBody()
}

async function done() {
  const current = session.value
  if (!open.value || !current || closing.value) return
  closing.value = true
  const result = await current.finish()
  closing.value = false
  if (result === 'failed') return
  current.dispose()
  session.value = undefined
  open.value = false
  setTimeout(() => surface.value?.replace({ title: '', content: EMPTY_DOC }), 520)
}

onClickOutside(root, () => void done(), {
  ignore: ['[data-slot=popover-content]', '[data-slot=dropdown-menu-content]', '[data-slot=tooltip-content]', '[role=alertdialog]', '[data-sonner-toaster]', '[aria-label="Format selection"]'],
})
onBeforeUnmount(() => session.value?.dispose())

defineExpose({ begin, isOpen: () => open.value })
</script>

<template>
  <div
    ref="root"
    :data-note-color="session?.color.value ?? 'default'"
    class="relative mx-auto w-full max-w-2xl rounded-2xl bg-(--note-bg) transition-[background-color,box-shadow] duration-500 ease-(--ease-standard)"
    :class="open ? 'shadow-floating' : 'shadow-resting'"
    @keydown.esc.stop="done"
  >
    <Collapse :open="open">
      <div class="flex items-center justify-between gap-2 px-3 pt-3 pl-5">
        <SaveStatus v-if="session && (session.snapshot.value.status !== 'saved' || session.id.value)" :status="session.snapshot.value.status" :message="session.snapshot.value.message" @retry="session.retry()" />
        <span v-else class="text-[0.8125rem] text-muted-foreground">New note</span>
        <div v-if="session" class="flex items-center gap-0.5">
          <NoteColorPicker :model-value="session.color.value" @update:model-value="session.setColor" />
          <ActionTooltip :label="session.isPinned.value ? 'Unpin note' : 'Pin note'">
            <Button variant="ghost" size="icon-sm" :aria-label="session.isPinned.value ? 'Unpin note' : 'Pin note'" :aria-pressed="session.isPinned.value" :class="session.isPinned.value && 'bg-accent text-foreground'" @click="session.togglePin()">
              <IconPinFilled v-if="session.isPinned.value" aria-hidden="true" />
              <IconPin v-else aria-hidden="true" />
            </Button>
          </ActionTooltip>
          <Button size="sm" class="ml-1.5" :disabled="closing" @click="done"><IconCheckFilled aria-hidden="true" />Done</Button>
        </div>
      </div>
    </Collapse>

    <NoteSurface
      ref="surface"
      variant="composer"
      autofocus="none"
      :collapsed="!open"
      title=""
      :content="EMPTY_DOC"
      @title="session?.edit({ title: $event })"
      @content="session?.edit({ content: $event })"
      @save="session?.flush()"
    />

    <button
      type="button"
      class="absolute inset-x-0 top-0 flex h-14 items-center rounded-2xl pr-14 pl-5 text-left text-base text-muted-foreground outline-none transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-ring"
      :class="open && 'pointer-events-none opacity-0'"
      :tabindex="open ? -1 : 0"
      :aria-hidden="open"
      @click="begin('note')"
    >
      Take a note…
    </button>
    <IconAction
      label="New checklist"
      size="icon"
      class="absolute top-2 right-2 transition-opacity duration-150"
      :class="open && 'pointer-events-none opacity-0'"
      :tabindex="open ? -1 : 0"
      :aria-hidden="open"
      @click="begin('checklist')"
    >
      <IconListCheckFilled aria-hidden="true" />
    </IconAction>
  </div>
</template>
