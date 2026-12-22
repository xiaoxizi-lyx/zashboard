import { defaultRangeExtractor, type Range } from '@tanstack/vue-virtual'

// Keep a second, bounded window mounted without rendering all the rows between it
// and the viewport. The virtualizer expects sorted, unique, in-bounds indices.
export const keepRows = (first: number, last: number) => (range: Range) => {
  const visible = defaultRangeExtractor(range)
  const before = Math.max(0, first)
  const after = Math.min(range.count - 1, last)
  const start = visible[0]
  const end = visible[visible.length - 1]

  for (let i = Math.min(start - 1, after); i >= before; i--) visible.unshift(i)
  for (let i = Math.max(end + 1, before); i <= after; i++) visible.push(i)
  return visible
}
