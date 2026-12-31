import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toKeywordBlocksFile } from './keywordBlocksFile.ts'
import { toNewsCodeStyle } from './newsCodeStyles.ts'

test('변수 이름 자리는 const나 List 안의 글자가 아니라 실제 변수 이름을 가리킨다', () => {
  const words = ['on', 'co', 'List', 'Article', '엔비디아']
  for (const path of ['a.ts', 'a.vue', 'A.java', 'a.py']) {
    for (const articles of [[], ['제목']]) {
      const { content, keywordSpots } = toKeywordBlocksFile(
        words.map((word, index) => ({
          keywordId: index,
          word,
          totalCount: articles.length,
          articles,
        })),
        toNewsCodeStyle(path),
        {
          emptyComments: [],
          headerComments: [],
          emptyBlockComment: '글 없음',
          toMoreText: () => undefined,
          toFields: (title) => [{ name: 'title', value: title }],
        },
      )
      const lines = content.split('\n')

      assert.deepEqual(
        keywordSpots.map((spot) =>
          lines[spot.lineNumber - 1].slice(spot.startColumn - 1),
        ),
        keywordSpots.map((spot) => {
          const line = lines[spot.lineNumber - 1]
          return `${spot.word}${line.slice(line.indexOf(' = '))}`
        }),
        path,
      )
      assert.ok(
        keywordSpots.every(
          (spot) => spot.endColumn - spot.startColumn === spot.word.length,
        ),
      )
      assert.equal(keywordSpots.length, words.length)
    }
  }
})
