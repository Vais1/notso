<script setup lang="ts">
import { computed } from 'vue'
import { IconDeviceDesktopFilled, IconMoonFilled, IconSunFilled } from '@tabler/icons-vue'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTheme, type ThemePreference } from '@/composables/useTheme'

const { preference } = useTheme()

const options = [
  { value: 'system', label: 'System theme', icon: IconDeviceDesktopFilled },
  { value: 'light', label: 'Light theme', icon: IconSunFilled },
  { value: 'dark', label: 'Dark theme', icon: IconMoonFilled },
] as const
const index = computed(() => options.findIndex((o) => o.value === preference.value))

function onKey(event: KeyboardEvent) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key as 'ArrowRight']
  if (!step) return
  event.preventDefault()
  const next = options[(index.value + step + options.length) % options.length]!
  preference.value = next.value as ThemePreference
  ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-value="${next.value}"]`)?.focus()
}
</script>

<template>
  <div role="radiogroup" aria-label="Theme" class="relative inline-grid shrink-0 grid-cols-3 rounded-lg bg-muted p-0.5" @keydown="onKey">
    <span
      data-keep-transition
      class="pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-0.25rem)/3)] rounded-md bg-card shadow-resting transition-transform duration-[480ms] ease-(--ease-spring)"
      :style="{ transform: `translateX(${index * 100}%)` }"
      aria-hidden="true"
    ></span>
    <Tooltip v-for="option in options" :key="option.value">
      <TooltipTrigger as-child>
        <button
          type="button"
          role="radio"
          :data-value="option.value"
          :aria-checked="preference === option.value"
          :aria-label="option.label"
          :tabindex="preference === option.value ? 0 : -1"
          class="relative z-10 inline-flex size-8 items-center justify-center rounded-md outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring"
          :class="preference === option.value ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'"
          @click="preference = option.value as ThemePreference"
        >
          <component :is="option.icon" class="size-[17px]" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{{ option.label }}</TooltipContent>
    </Tooltip>
  </div>
</template>
