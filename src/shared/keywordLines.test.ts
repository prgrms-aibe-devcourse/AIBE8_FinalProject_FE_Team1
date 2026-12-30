import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  readKeywordWord,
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
