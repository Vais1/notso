<script setup lang="ts">
import { computed, inject, ref, type Ref } from 'vue'

const props = defineProps<{ text: string }>()
const terms = inject<Ref<string[]>>('searchTerms', ref([]))

const parts = computed(() => {
  const words = terms.value
  if (!words.length) return [{ text: props.text, hit: false }]
  const pattern = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  // Splitting on a capture group puts every match at an odd index.
  return props.text.split(pattern).map((text, i) => ({ text, hit: i % 2 === 1 }))
})
</script>

<template>
  <template v-for="(part, i) in parts" :key="i"><mark v-if="part.hit" class="rounded-[4px] bg-primary/20 px-0.5 text-inherit">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template>
</template>
