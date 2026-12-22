import type { Virtualizer } from '@tanstack/vue-virtual'
import { ref, type InjectionKey } from 'vue'

export const preventIOSScrollReplay = (virtualizer: Virtualizer<HTMLElement, Element>) => {
  const isIOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 0)
  if (!isIOS) return

  // iOS defers scroll corrections until momentum stops. Keep measuring during
  // a swipe, but only compensate idle resizes entirely above the viewport.
  virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (row, _delta, instance) =>
    !instance.isScrolling && row.end <= (instance.scrollOffset ?? 0)
}

export type ScrollProxyNodeIntoView = (name: string) => void

export const scrollNodeIntoViewKey: InjectionKey<ScrollProxyNodeIntoView> =
  Symbol('scrollNodeIntoView')

export const highlightedProxyNode = ref('')

let highlightTimer: ReturnType<typeof setTimeout> | undefined

export const highlightProxyNode = (name: string) => {
  highlightedProxyNode.value = name
  clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => {
    if (highlightedProxyNode.value === name) {
      highlightedProxyNode.value = ''
    }
  }, 1500)
}
