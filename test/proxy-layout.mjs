// Node 22.18+ / node --test test/proxy-layout.mjs
import { Virtualizer } from '@tanstack/vue-virtual'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { preventIOSScrollReplay } from '../src/helper/proxies-scroll.ts'
import { keepRows } from '../src/helper/virtual-range.ts'
import { createVirtualRowShift } from '../src/helper/virtual-row-shift.ts'

test('定位窗口保留末行，远距离定位不挂载中间的所有节点', () => {
  const range = { startIndex: 0, endIndex: 1, overscan: 0, count: 3 }
  assert.deepEqual(keepRows(-2, 4)(range), [0, 1, 2])
  assert.deepEqual(keepRows(997, 1002)({ ...range, count: 1000 }), [0, 1, 997, 998, 999])
  assert.deepEqual(
    keepRows(1, 4)({ startIndex: 4, endIndex: 5, overscan: 1, count: 8 }),
    [1, 2, 3, 4, 5, 6],
  )
})

test('iOS 滑到顶部后不重放换行增加的高度，静止时仍能校正视口上方的尺寸变化', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { userAgent: 'iPhone' },
  })
  t.after(() => Object.defineProperty(globalThis, 'navigator', descriptor))

  const writes = []
  let scroll
  const element = { clientHeight: 412, scrollHeight: 3000 }
  const list = new Virtualizer({
    count: 40,
    estimateSize: () => 56,
    initialRect: { width: 390, height: element.clientHeight },
    getScrollElement: () => element,
    observeElementRect: () => {},
    observeElementOffset: (_, notify) => {
      scroll = notify
    },
    scrollToFn: (top, { adjustments = 0 }) => writes.push(top + adjustments),
  })
  preventIOSScrollReplay(list)
  t.after(list._didMount())
  list._willUpdate()
  writes.length = 0
  scroll(1800, true)
  for (let i = 23; i >= 0; i--) {
    scroll((i + 2) * 56, true)
    list.getVirtualItems()
    list.resizeItem(i, 76)
  }
  scroll(0, false)
  assert.deepEqual(writes, [])
  assert.equal(list.getTotalSize(), 40 * 56 + 480)

  scroll(600, false)
  list.resizeItem(0, 96)
  assert.deepEqual(writes, [620])
})

test('多组收起时列高同步变化，最后一张卡片交接后释放占位', async (t) => {
  const timing = { duration: 260, fill: 'both' }
  const retained = []
  const makeRow = () => {
    const classes = new Set()
    return {
      classes,
      classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) },
      style: { setProperty() {}, removeProperty() {} },
      isConnected: true,
      animate(frames, options) {
        assert.equal(options, timing)
        this.frames = frames
        return { finished: Promise.resolve(), cancel() {} }
      },
    }
  }
  const column = makeRow()
  column.style.height = '1256px'
  const first = makeRow()
  const second = makeRow()
  column.children = [first, second]
  first.parentElement = second.parentElement = column

  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  }
  globalThis.getComputedStyle = (node) => node.style
  t.after(() => {
    delete globalThis.MutationObserver
    delete globalThis.getComputedStyle
  })
  const measured = []
  const shift = createVirtualRowShift(
    () => column,
    (row) => measured.push(row),
    (keep) => retained.push(keep),
  )
  shift.begin(first, -400, timing, () => {})
  assert.deepEqual(column.frames.height, ['1256px', '856px'])
  assert.equal(second.frames.transform.at(-1), 'translateY(-400px)')
  shift.begin(second, -100, timing, () => {})
  assert.deepEqual(column.frames.height, ['1256px', '756px'])
  const pending = shift.end(first)
  assert.deepEqual(retained, [true])
  assert.ok(column.classes.has('virtual-column-shrinking'))
  await Promise.all([pending, shift.end(second)])
  assert.deepEqual(measured, [first, second])
  assert.deepEqual(retained, [true, false])
  assert.equal(column.classes.size, 0)
  assert.equal(second.classes.size, 0)
  shift.destroy()
})
