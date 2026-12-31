import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  readKeywordWord,
  toDeletedSubscriptions,
  toMissingCustomWordsText,
  toSubscribedLineNumbers,
} from './keywordLines.ts'
import { toNewsCodeStyle } from './newsCodeStyles.ts'

test('따옴표 세 모양을 모두 받고 끝의 쉼표를 뺀다', () => {
  const style = toNewsCodeStyle('keywords.ts')
  for (const line of [
    '"스레드"',
    "'스레드'",
    '스레드',
    '  "스레드",',
    "\t'스레드' , ",
    '스레드,',
    '"스레드',
  ]) {
    assert.equal(readKeywordWord(line, style), '스레드', line)
  }
})

test('단어가 아닌 줄은 undefined다', () => {
  const style = toNewsCodeStyle('keywords.vue')
  for (const line of [
    '',
    '   ',
    ',',
    '""',
    '" ",',
    '// 메모',
    '  //메모',
    'const A = [',
    'const A = []',
    ']',
    '];',
    ');',
    '"가", "나"',
    '<script setup lang="ts">',
    '</script>',
  ]) {
    assert.equal(readKeywordWord(line, style), undefined, line)
  }
})

test('주석 기호는 파일 언어를 따른다', () => {
  assert.equal(
    readKeywordWord('# 메모', toNewsCodeStyle('keywords.py')),
    undefined,
  )
  assert.equal(readKeywordWord('C#', toNewsCodeStyle('keywords.py')), 'C#')
})

test('별칭을 쓴 줄과 대표 단어 줄에 모두 점이 찍힌다', () => {
  const lines = [
    { lineNumber: 3, word: '앤트로픽' },
    { lineNumber: 4, word: 'GPT' },
    { lineNumber: 9, word: 'Anthropic' },
  ]
  const keywordIdByWord = new Map([
    ['앤트로픽', 2],
    ['GPT', 1],
    ['Anthropic', 2],
  ])

  assert.deepEqual(
    toSubscribedLineNumbers(lines, keywordIdByWord, new Set([2])),
    [3, 9],
  )
})

test('별칭으로 쓴 단어는 덧붙이지 않는다', () => {
  const style = toNewsCodeStyle('keywords.ts')
  const keywordIdByWord = new Map([
    ['스레드', 90],
    ['Threads', 90],
  ])

  const text = toMissingCustomWordsText(
    'Threads\n',
    [{ keywordId: 90, word: '스레드' }],
    keywordIdByWord,
    style,
  )

  assert.equal(text, '')
})

// 떠날 때의 비교: 앤트로픽(2)과 스레드(90)를 구독했고, 두 단어가 글에 있는 것을 본 상태가 기본이다
const LEFT_FILE = {
  text: '"GPT",\n"앤트로픽",\n"스레드",\n',
  trackedWords: new Set(['GPT', '앤트로픽', '스레드']) as
    Set<string> | undefined,
  keywordIdByWord: new Map([
    ['GPT', 1],
    ['앤트로픽', 2],
    ['Anthropic', 2],
    ['스레드', 90],
  ]),
  subscribedKeywordIds: new Set([2, 90]),
}

function toDeletedWords(file: Partial<typeof LEFT_FILE>): string[] {
  return toDeletedSubscriptions(
    { ...LEFT_FILE, ...file },
    toNewsCodeStyle('keywords.ts'),
  ).map(({ word }) => word)
}

test('떠날 때 줄이 사라진 구독만 해제한다. 구독하지 않은 단어는 지워도 해제하지 않는다', () => {
  assert.deepEqual(toDeletedWords({}), [])
  assert.deepEqual(toDeletedWords({ text: '"앤트로픽",\n' }), ['스레드'])
  assert.deepEqual(toDeletedWords({ text: '' }), ['앤트로픽', '스레드'])
})

test('구독 목록이 아직 글에 들어가지 않았으면 해제하지 않는다', () => {
  assert.deepEqual(toDeletedWords({ text: '', trackedWords: undefined }), [])
})

test('구독 중이어도 글에 보인 적 없는 단어는 해제하지 않는다', () => {
  assert.deepEqual(
    toDeletedWords({ text: '"GPT",\n', trackedWords: new Set(['GPT']) }),
    [],
  )
})

test('별칭으로 쓴 줄이 남아 있으면 해제하지 않고, 둘 다 지우면 한 번만 해제한다', () => {
  const trackedWords = new Set(['앤트로픽', 'Anthropic', '스레드'])
  assert.deepEqual(
    toDeletedWords({ text: 'Anthropic\n스레드', trackedWords }),
    [],
  )
  assert.deepEqual(toDeletedWords({ text: '스레드', trackedWords }), [
    '앤트로픽',
  ])
})

test('같은 단어 두 줄 중 하나만 지우면 해제하지 않는다', () => {
  assert.deepEqual(
    toDeletedWords({ text: '"앤트로픽",\n스레드\n"스레드",' }),
    [],
  )
  assert.deepEqual(toDeletedWords({ text: '"앤트로픽",\n"스레드",' }), [])
})

test('줄을 옮기면 해제하지 않고, 주석으로 바꾸면 해제한다', () => {
  assert.deepEqual(
    toDeletedWords({ text: '스레드\n\n"GPT",\n"앤트로픽",' }),
    [],
  )
  assert.deepEqual(toDeletedWords({ text: '"앤트로픽",\n// "스레드",' }), [
    '스레드',
  ])
})

test('로그아웃으로 글과 구독이 비워지면 해제하지 않는다', () => {
  assert.deepEqual(
    toDeletedWords({
      text: '',
      trackedWords: undefined,
      subscribedKeywordIds: new Set(),
    }),
    [],
  )
})

test('줄 끝 주석을 빼고 단어만 읽는다', () => {
  for (const [path, mark] of [
    ['keywords.ts', '//'],
    ['keywords.py', '#'],
  ]) {
    const style = toNewsCodeStyle(path)
    for (const line of [
      `"구글", ${mark} 메모`,
      `"구글" ${mark} "메모", 둘`,
      `'구글',${mark}메모`,
      `구글 ${mark} 메모`,
      `  구글, ${mark} 가, 나 = 다`,
    ]) {
      assert.equal(readKeywordWord(line, style), '구글', line)
    }
    assert.equal(readKeywordWord(`] ${mark} 끝`, style), undefined)
    assert.equal(readKeywordWord(`, ${mark} 메모`, style), undefined)
  }
})

test('따옴표 안이나 단어에 붙은 주석 기호는 단어의 일부다', () => {
  const python = toNewsCodeStyle('keywords.py')
  const typescript = toNewsCodeStyle('keywords.ts')

  assert.equal(readKeywordWord('"가 # 나", # 메모', python), '가 # 나')
  assert.equal(readKeywordWord('C# # 메모', python), 'C#')
  assert.equal(readKeywordWord('"가 // 나", // 메모', typescript), '가 // 나')
  assert.equal(readKeywordWord('가//나', typescript), '가//나')
  assert.equal(readKeywordWord('C #', typescript), 'C #')
})

test('쉼표로 여러 단어를 쓴 줄은 단어가 아니다', () => {
  const style = toNewsCodeStyle('keywords.ts')
  for (const line of [
    '구글, 애플',
    '구글,애플,',
    "'구글', '애플'",
    '"구글", "애플"',
    '구글, 애플 // 메모',
  ]) {
    assert.equal(readKeywordWord(line, style), undefined, line)
  }
  assert.equal(readKeywordWord('"구글, 애플"', style), '구글, 애플')
})
