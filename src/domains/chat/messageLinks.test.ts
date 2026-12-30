import assert from 'node:assert/strict'
import { test } from 'node:test'
import { splitLinks } from './messageLinks.ts'

const linksOf = (content: string) =>
  splitLinks(content)
    .filter(({ isLink }) => isLink)
    .map(({ text }) => text)

test('메시지를 글과 주소로 나누고 원래 글은 그대로 남는다', () => {
  // given
  const content = '여기 https://a.com/b?c=1 와\nhttp://d.com 봐'

  // when
  const parts = splitLinks(content)

  // then
  assert.deepEqual(linksOf(content), ['https://a.com/b?c=1', 'http://d.com'])
  assert.equal(parts.map(({ text }) => text).join(''), content)
})

test('주소 뒤의 마침표와 괄호와 한글은 링크에 넣지 않는다', () => {
  // when & then
  assert.deepEqual(linksOf('(https://a.com/b).'), ['https://a.com/b'])
  assert.deepEqual(linksOf('https://a.com을 봐'), ['https://a.com'])
  assert.deepEqual(linksOf('https://a.com/Java_(language)'), [
    'https://a.com/Java_(language)',
  ])
})

test('http와 https가 아닌 주소는 링크로 만들지 않는다', () => {
  // when & then
  assert.deepEqual(
    linksOf('javascript:alert(1) ftp://a.com www.a.com https://'),
    [],
  )
})
