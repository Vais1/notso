<script setup lang="ts">
/** Height and opacity animate together; collapsed content is out of focus, the accessibility tree and hit-testing. */
defineProps<{ open: boolean }>()
</script>

<template>
  <div
    class="grid"
    :class="open ? 'grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'"
    :style="{
      transition: `grid-template-rows 500ms var(--ease-standard), opacity 380ms var(--ease-standard) ${open ? '120ms' : '0s'}, visibility 0s linear ${open ? '0s' : '500ms'}`,
    }"
    :inert="!open || undefined"
    :aria-hidden="!open"
  >
    <div class="min-h-0 overflow-hidden"><slot /></div>
  </div>
</template>
