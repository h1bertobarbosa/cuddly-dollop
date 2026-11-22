import { onMounted, onUnmounted, ref } from 'vue'

const query = '(max-width: 767px)'

export function useCompactViewport() {
  const media =
    typeof window === 'undefined' || !window.matchMedia ? undefined : window.matchMedia(query)
  const isCompact = ref(media?.matches ?? false)
  const update = (event: MediaQueryListEvent) => {
    isCompact.value = event.matches
  }

  onMounted(() => media?.addEventListener('change', update))
  onUnmounted(() => media?.removeEventListener('change', update))

  return isCompact
}
