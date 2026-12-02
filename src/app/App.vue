<script setup lang="ts">
import { SileoToaster } from 'sileo-vue'
import { TooltipProvider } from '@/components/ui/tooltip'
</script>

<template>
  <TooltipProvider :delay-duration="500" :skip-delay-duration="200">
    <RouterView />
    <SileoToaster position="bottom-center" />
  </TooltipProvider>
</template>
