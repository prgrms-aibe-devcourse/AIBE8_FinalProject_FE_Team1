import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fitInside } from './shrinkImage.ts'

test('긴 쪽을 기준으로 비율을 지켜 줄인다', () => {
  assert.deepEqual(fitInside(4000, 3000, 1600), { width: 1600, height: 1200 })
  assert.deepEqual(fitInside(3000, 4000, 1600), { width: 1200, height: 1600 })
})

test('작은 사진은 키우지 않고, 아주 긴 사진도 0이 되지 않는다', () => {
  assert.deepEqual(fitInside(300, 200, 1600), { width: 300, height: 200 })
  assert.deepEqual(fitInside(20000, 2, 1600), { width: 1600, height: 1 })
})
