import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toDisguiseRole } from './disguiseRoles.ts'

test('기술 블로그 회사 8곳의 위장 코드 역할이 서로 다르다', () => {
  const companies = [
    'toss',
    'kakao',
    'kakaopay',
    'lycorp',
    'banksalad',
    'buzzvil',
    'oliveyoung',
    'inflab',
  ]

  const roles = companies.map((company) =>
    toDisguiseRole(`src/tech-blog/${company}.tsx`),
  )

  assert.equal(new Set(roles).size, companies.length)
})

test('테마가 바뀌어 파일 이름과 확장자가 달라져도 같은 회사는 같은 역할이다', () => {
  assert.equal(
    toDisguiseRole('src/main/java/com/dashboard/techblog/Buzzvil.java'),
    toDisguiseRole('src/tech-blog/buzzvil.tsx'),
  )
})
