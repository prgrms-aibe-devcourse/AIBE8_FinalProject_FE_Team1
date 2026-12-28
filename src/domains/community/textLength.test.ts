import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countCharacters } from './textLength.ts'

test('이모지도 서버처럼 한 글자로 센다', () => {
  assert.equal(countCharacters('안녕😀'), 3)
  assert.equal(countCharacters(''), 0)
})
