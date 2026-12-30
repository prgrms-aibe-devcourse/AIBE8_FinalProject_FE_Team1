import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appendPage, canLoadMore, toCompanies } from './techBlogPages.ts'

const toss = { sourceId: 1, name: '토스', fileName: 'toss' }
const kakao = { sourceId: 2, name: '카카오', fileName: 'kakao' }
const article = {
  id: 10,
  title: '제목',
  content: '요약',
  link: 'https://example.com',
  source: '토스',
  date: '2026-12-31',
}
const page = { items: [article], nextCursor: null, hasNext: false }
const fulfilled = { status: 'fulfilled' as const, value: page }
const rejected = { status: 'rejected' as const, reason: new Error() }

test('한 곳이 실패해도 나머지 회사의 글은 남고 실패한 회사는 다시 받을 수 있다', () => {
  // when
  const companies = toCompanies([toss, kakao], [fulfilled, rejected], [])

  // then
  assert.deepEqual(companies[0].articles, [article])
  assert.equal(canLoadMore(companies[0]), false)
  assert.equal(companies[1].isLoadFailed, true)
  assert.equal(canLoadMore(companies[1]), true)
})

test('실패한 회사를 다시 받으면 글이 보이고 실패 표시가 없어진다', () => {
  // given
  const [failed] = toCompanies([toss], [rejected], [])

  // when
  const loaded = appendPage(failed, page)

  // then
  assert.deepEqual(loaded.articles, [article])
  assert.equal(loaded.isLoadFailed, false)
})

test('새로고침이 실패하면 전에 받은 글을 그대로 둔다', () => {
  // given
  const previous = toCompanies([toss], [fulfilled], [])

  // when
  const companies = toCompanies([toss], [rejected], previous)

  // then
  assert.deepEqual(companies, previous)
})
