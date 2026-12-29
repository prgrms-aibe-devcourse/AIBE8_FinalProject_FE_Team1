import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesChatTitle } from './chatSearch.ts'

const TITLE = 'What is everyone talking about?'

test('검색창이 비었거나 빈칸뿐이면 대화를 모두 보여 준다', () => {
  assert.equal(matchesChatTitle(TITLE, ''), true)
  assert.equal(matchesChatTitle(TITLE, '   '), true)
})

test('앞뒤 빈칸과 대소문자를 가리지 않고 제목에서 찾는다', () => {
  assert.equal(matchesChatTitle(TITLE, ' EVERYONE '), true)
})

test('제목에 없는 글자를 쓰면 대화를 보여 주지 않는다', () => {
  assert.equal(matchesChatTitle(TITLE, 'weather'), false)
})
