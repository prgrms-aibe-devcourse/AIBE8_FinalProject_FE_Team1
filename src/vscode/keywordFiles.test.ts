import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toKeywordFile } from '../domains/news/keywordFile.ts'
import { toTechFeedKeywordsFile } from '../domains/techfeed/techFeedFiles.ts'
import {
  toKeywordLines,
  toMissingCustomWordsText,
  toSubscribedLineNumbers,
} from '../shared/keywordLines.ts'
import { toNewsCodeStyle } from '../shared/newsCodeStyles.ts'

// 폴더 구조 테마 6개의 키워드 파일 경로 (folderThemes/)
const THEME_FILES = [
  {
    theme: 'react',
    news: 'src/news/subscription/keywords.tsx',
    techFeed: 'src/techfeed/subscription/keywords.tsx',
  },
  {
    theme: 'nextjs',
    news: 'app/news/subscription/keywords.tsx',
    techFeed: 'app/techfeed/subscription/keywords.tsx',
  },
  {
    theme: 'vue',
    news: 'src/news/subscription/keywords.vue',
    techFeed: 'src/techfeed/subscription/keywords.ts',
  },
  {
    theme: 'vanilla',
    news: 'js/news/subscription/keywords.js',
    techFeed: 'js/techfeed/subscription/keywords.js',
  },
  {
    theme: 'spring',
    news: 'news/subscription/Keywords.java',
    techFeed: 'techfeed/subscription/Keywords.java',
  },
  {
    theme: 'django',
    news: 'news/subscription/keywords.py',
    techFeed: 'techfeed/subscription/keywords.py',
  },
]
const GROUPS = [
  {
    category: 'AI',
    keywords: [
      { keywordId: 1, word: 'GPT' },
      { keywordId: 2, word: '앤트로픽' },
    ],
  },
  { category: 'ETC', keywords: [] },
  { category: 'DEV', keywords: [{ keywordId: 3, word: 'C++' }] },
]
const CATEGORIES = [{ category: 'DEV', name: '개발/기술', fileName: 'dev' }]
const CUSTOM_WORDS = [
  { keywordId: 90, word: '스레드' },
  { keywordId: 91, word: '가상 "스레드"' },
]
const KEYWORD_ID_BY_WORD = new Map(
  [...GROUPS.flatMap((group) => group.keywords), ...CUSTOM_WORDS].map(
    ({ word, keywordId }) => [word, keywordId],
  ),
)

for (const { theme, news, techFeed } of THEME_FILES) {
  for (const [name, path, toFile] of [
    ['뉴스', news, toKeywordFile],
    ['테크 피드', techFeed, toTechFeedKeywordsFile],
  ] as const) {
    const style = toNewsCodeStyle(path)

    test(`${theme} ${name}: 단어 줄만 읽고 주석, 빈 줄, 배열을 열고 닫는 줄은 건너뛴다`, () => {
      const text = toFile(GROUPS, CATEGORIES, CUSTOM_WORDS, style)

      const words = toKeywordLines(text, style).map((line) => line.word)

      assert.deepEqual(words, [
        'GPT',
        '앤트로픽',
        'C++',
        '스레드',
        '가상 "스레드"',
      ])
    })

    test(`${theme} ${name}: 줄 끝에 주석을 달아도 같은 단어로 읽는다`, () => {
      const text = toFile(GROUPS, CATEGORIES, CUSTOM_WORDS, style)
      const commentedText = text
        .split('\n')
        .map((line) => `${line} ${style.commentPrefix} 메모`)
        .join('\n')

      assert.deepEqual(
        toKeywordLines(commentedText, style),
        toKeywordLines(text, style),
      )
    })

    test(`${theme} ${name}: 단어가 하나도 없는 파일에는 누를 줄이 없다`, () => {
      const text = toFile([], CATEGORIES, [], style)

      assert.deepEqual(toKeywordLines(text, style), [])
      assert.ok(!text.includes('내가 추가한 단어'))
    })

    test(`${theme} ${name}: 줄 번호가 실제 줄과 같고, 위에 줄을 넣어도 점이 같은 단어에 남는다`, () => {
      const text = toFile(GROUPS, CATEGORIES, [], style)
      const subscribedIds = new Set([2])
      const toDottedLines = (currentText: string) =>
        toSubscribedLineNumbers(
          toKeywordLines(currentText, style),
          KEYWORD_ID_BY_WORD,
          subscribedIds,
        ).map((lineNumber) => currentText.split('\n')[lineNumber - 1].trim())
      const before = toDottedLines(text)

      const after = toDottedLines(`새 단어\n\n${text}`)

      assert.equal(before.length, 1)
      assert.match(before[0], /^"앤트로픽",?$/)
      assert.deepEqual(after, before)
    })

    test(`${theme} ${name}: 덧붙인 단어도 다시 읽히고, 두 번 덧붙지 않는다`, () => {
      const text = `${toFile(GROUPS, CATEGORIES, [], style)}스레드`
      const append = (currentText: string) =>
        toMissingCustomWordsText(
          currentText,
          CUSTOM_WORDS,
          KEYWORD_ID_BY_WORD,
          style,
        )

      const appended = text + append(text)

      const words = toKeywordLines(appended, style).map((line) => line.word)
      assert.deepEqual(words.slice(-2), ['스레드', '가상 "스레드"'])
      assert.equal(append(appended), '')
    })
  }
}
