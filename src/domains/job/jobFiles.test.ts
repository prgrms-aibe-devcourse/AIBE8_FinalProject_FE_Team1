import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  findJobCategory,
  isDevelopmentJob,
  JOB_FILES,
  toJobFilePath,
} from './jobFiles.ts'

test('직무 10개의 파일 경로가 모두 다르고, 경로로 그 직무를 다시 찾는다', () => {
  const paths = JOB_FILES.map(({ category }) =>
    toJobFilePath('src/jobs', category),
  )

  assert.equal(new Set(paths).size, 10)
  assert.equal(paths[0], 'src/jobs/dev/backend.md')
  assert.deepEqual(
    paths.map((path) => findJobCategory('src/jobs', path)),
    JOB_FILES.map(({ category }) => category),
  )
})

test('채용공고 파일이 아닌 경로는 undefined다', () => {
  assert.equal(findJobCategory('src/jobs', 'src/news/AI.ts'), undefined)
})

test('개발 폴더의 직무만 개발 직무다', () => {
  assert.equal(isDevelopmentJob('DATA_AI'), true)
  assert.equal(isDevelopmentJob('DESIGN'), false)
})
