<script setup lang="ts">
import { IconFileOff } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-lg items-center justify-center">
    <EmptyState :icon="IconFileOff" title="Page not found" description="This page doesn't exist.">
      <Button as-child><RouterLink to="/">Back to notes</RouterLink></Button>
    </EmptyState>
  </main>
</template>
