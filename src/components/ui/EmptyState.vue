<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; description?: string }>()
</script>

<template>
  <div class="mx-auto flex max-w-sm flex-col items-center gap-3 px-4 py-16 text-center">
    <component :is="icon" class="size-12 text-muted-foreground/60" stroke-width="1.25" aria-hidden="true" />
    <h2 class="font-display text-xl font-medium tracking-[-0.02em]">{{ title }}</h2>
    <p v-if="description" class="text-muted-foreground">{{ description }}</p>
    <div class="mt-2 flex flex-wrap justify-center gap-2"><slot /></div>
  </div>
</template>
