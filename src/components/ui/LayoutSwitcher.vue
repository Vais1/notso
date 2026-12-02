<script setup lang="ts">
import { computed } from 'vue'
import { IconCheckFilled } from '@tabler/icons-vue'
import ActionTooltip from '@/components/ui/ActionTooltip.vue'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useLayout } from '@/composables/useLayout'
import { LAYOUTS } from '@/lib/layouts'

const { setLayout, effective } = useLayout()
const current = computed(() => LAYOUTS.find((l) => l.id === effective.value)!)
</script>

<template>
  <DropdownMenu>
    <ActionTooltip label="Change layout">
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" class="shrink-0 gap-2 px-2.5 text-foreground sm:px-3" :aria-label="`Layout: ${current.label}`">
          <component :is="current.icon" aria-hidden="true" />
          <span class="hidden text-[0.875rem] font-medium sm:inline">{{ current.label }}</span>
        </Button>
      </DropdownMenuTrigger>
    </ActionTooltip>
    <DropdownMenuContent align="end" class="w-44 rounded-xl border-0 p-1.5 shadow-floating">
      <DropdownMenuItem v-for="l in LAYOUTS" :key="l.id" class="h-9 gap-2.5 rounded-lg px-2.5" @select="setLayout(l.id)">
        <component :is="l.icon" class="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
        <span class="flex-1">{{ l.label }}</span>
        <IconCheckFilled v-if="effective === l.id" class="size-4" aria-hidden="true" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
