<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { IconBrandGithubFilled, IconKeyboardFilled, IconSearchFilled, IconXFilled } from '@tabler/icons-vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import IconAction from '@/components/ui/IconAction.vue'
import BrandMark from '@/components/ui/BrandMark.vue'
import LayoutSwitcher from '@/components/ui/LayoutSwitcher.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'

const query = defineModel<string>('query', { required: true })
defineProps<{ wide?: boolean }>()
defineEmits<{ shortcuts: []; submit: [] }>()
const input = ref<HTMLInputElement>()
const focused = ref(false)

function clear() {
  query.value = ''
  input.value?.focus()
}

function onSlash(event: KeyboardEvent) {
  const typing = (event.target as HTMLElement).closest('input, textarea, [contenteditable="true"], [role="dialog"], [role="alertdialog"]')
  const quick = (event.key === '/' && !event.metaKey && !event.ctrlKey) || (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey))
  if (quick && (!typing || (event.metaKey || event.ctrlKey) && (event.target as HTMLElement) === input.value)) {
    event.preventDefault()
    input.value?.focus()
  }
}
onMounted(() => document.addEventListener('keydown', onSlash))
onBeforeUnmount(() => document.removeEventListener('keydown', onSlash))
</script>

<template>
  <header class="sticky top-0 z-30 bg-background">
    <div :class="wide ? 'max-w-[112rem]' : 'max-w-6xl'" class="mx-auto flex h-16 w-full items-center gap-2 px-4 sm:gap-3 sm:px-6">
      <RouterLink to="/" class="shrink-0 rounded-xl" aria-label="All notes"><BrandMark /></RouterLink>

      <div class="relative min-w-0 flex-1 sm:mx-auto sm:max-w-xl">
        <IconSearchFilled class="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          ref="input"
          v-model="query"
          type="search"
          role="searchbox"
          aria-label="Search notes"
          placeholder="Search"
          maxlength="100"
          autocomplete="off"
          spellcheck="false"
          class="h-10 w-full appearance-none rounded-xl border border-transparent bg-muted pr-10 pl-10 text-[max(0.9375rem,16px)] outline-none transition-[background-color,border-color] duration-200 placeholder:text-muted-foreground focus-visible:border-input focus-visible:bg-card sm:text-[0.9375rem] [&::-webkit-search-cancel-button]:hidden"
          @focus="focused = true"
          @blur="focused = false"
          @keydown.esc="query && clear()"
          @keydown.enter="$emit('submit')"
        />
        <button v-if="query" type="button" class="absolute top-1/2 right-1 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Clear search" @click="clear">
          <IconXFilled class="size-4" aria-hidden="true" />
        </button>
        <kbd v-else-if="!focused" class="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border bg-card px-1.5 text-xs text-muted-foreground sm:block" aria-hidden="true">/</kbd>
      </div>

      <IconAction label="Keyboard shortcuts" hint="?" size="icon" class="hidden shrink-0 sm:inline-flex" @click="$emit('shortcuts')"><IconKeyboardFilled aria-hidden="true" /></IconAction>
      <LayoutSwitcher />
      <ThemeToggle />
      <ActionTooltip label="View on GitHub" side="bottom">
        <Button as="a" variant="ghost" size="icon" href="https://github.com/Vais1/notso" target="_blank" rel="noopener noreferrer" aria-label="View on GitHub" class="hidden shrink-0 sm:inline-flex">
          <IconBrandGithubFilled aria-hidden="true" />
        </Button>
      </ActionTooltip>
    </div>
  </header>
</template>
