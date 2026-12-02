import { onScopeDispose, ref, watch, type Ref } from 'vue'

/** Follows `source` after `ms` of quiet. An empty value is applied immediately so clearing feels instant. */
export function useDebounced(source: Ref<string>, ms: number): Ref<string> {
  const debounced = ref(source.value)
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(source, (value) => {
    clearTimeout(timer)
    if (value === '') debounced.value = value
    else timer = setTimeout(() => (debounced.value = value), ms)
  })
  onScopeDispose(() => clearTimeout(timer))
  return debounced
}
