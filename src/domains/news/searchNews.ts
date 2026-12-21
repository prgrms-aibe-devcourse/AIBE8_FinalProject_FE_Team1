import {
  toNewsCodeStyle,
  type NewsCodeStyle,
} from '../../shared/newsCodeStyles'
import type { NewsCategory } from './useNewsCategories'
import { toNewsFileContent } from './toNewsFileContent'

// 에디터에 열리는 뉴스 파일 안에서 키워드가 들어간 줄
export type NewsLineMatch = {
  path: string
  fileName: string
  lineNumber: number
  column: number
  lineText: string
}

const MAX_MATCH_COUNT = 50

// 검색 경로의 앞부분. 탐색기 경로 src/news/ai.tsx → 검색 경로 news/ai
const SEARCH_PATH_PREFIX = 'news/'

// Command Palette 입력을 나눈 결과 (와이어프레임 P-04)
// - 엔비디아          → keyword만: 모든 뉴스 파일에서 찾는다
// - news/ai          → path만: 경로가 맞는 파일 후보를 보여 준다
// - news/ai:엔비디아  → path + keyword: 그 파일 안에서만 찾는다
export type NewsSearchQuery = {
  // '/'가 들어 있으면 경로로 본다. 없으면 undefined
  path: string | undefined
  keyword: string
}

export function parseNewsSearchQuery(input: string): NewsSearchQuery {
  const trimmedInput = input.trim()
  if (!trimmedInput.includes('/')) {
    return { path: undefined, keyword: trimmedInput }
  }
  // 처음 나온 ':' 앞은 경로, 뒤는 키워드. ':'가 없으면 키워드는 빈 글자
  const colonIndex = trimmedInput.indexOf(':')
  if (colonIndex === -1) {
    return { path: trimmedInput.toLowerCase(), keyword: '' }
  }
  return {
    path: trimmedInput.slice(0, colonIndex).toLowerCase(),
    keyword: trimmedInput.slice(colonIndex + 1).trim(),
  }
}

// 카테고리의 검색 경로 (예: news/ai). 확장자는 폴더 구조 테마마다 달라질 수 있어 뺀다
export function toNewsSearchPath(category: NewsCategory): string {
  return SEARCH_PATH_PREFIX + category.fileName.replace(/\.[^.]+$/, '')
}

// 입력한 경로로 시작하는 파일 후보 (news/a → news/ai)
export function findPathCandidates(
  categories: NewsCategory[],
  path: string,
): NewsCategory[] {
  return categories.filter((category) =>
    toNewsSearchPath(category).startsWith(path),
  )
}

// 경로가 딱 맞는 파일 (news/ai:엔비디아의 news/ai). 없으면 빈 배열이라 결과도 없다
export function findPathCategories(
  categories: NewsCategory[],
  path: string,
): NewsCategory[] {
  return categories.filter((category) => toNewsSearchPath(category) === path)
}

// 에디터에 보이는 내용과 똑같은 텍스트에서 찾아야 줄 번호가 맞는다.
// toFilePath: 카테고리 파일이 탐색기의 어디에 있는지. 폴더 구조 테마마다 달라서 화면(vscode)이 넘겨준다 (#137)
// maxCount: Command Palette는 50줄까지, 사이드바 Search는 전부 보여 준다
export function searchNewsLines(
  categories: NewsCategory[],
  keyword: string,
  toFilePath: (category: NewsCategory) => string,
  maxCount = MAX_MATCH_COUNT,
): NewsLineMatch[] {
  const lowerKeyword = keyword.trim().toLowerCase()
  if (lowerKeyword === '') {
    return []
  }

  return categories
    .flatMap((category) => {
      const path = toFilePath(category)
      // 파일 언어(.tsx·.java·.py …)마다 배열 모양이 달라서, 그 파일에 보이는 모양 그대로 찾는다 (#157)
      const style = toNewsCodeStyle(path)
      return toNewsFileContent(category, style)
        .split('\n')
        .map((lineText, index) => ({
          path,
          // 경로의 마지막 부분 (예: src/news/ai.tsx → ai.tsx)
          fileName: path.slice(path.lastIndexOf('/') + 1),
          lineNumber: index + 1,
          column: findValueColumn(lineText, lowerKeyword, style),
          lineText: lineText.trim(),
        }))
    })
    .filter((match) => match.column > 0)
    .slice(0, maxCount)
}

// 키워드를 찾을 줄: 기사의 제목(title)·요약(content) 줄만 (요구사항 KEYWORD-01).
// 링크·출처·날짜 줄과 주석은 찾지 않는다.
// 제목·요약 줄의 값 안에서 키워드가 시작하는 칸 번호 (1부터). 못 찾으면 0.
// 값 앞부분('title: ', '.title(')은 빼고 찾아서, 'title'을 검색해도 모든 제목 줄이 걸리지 않게 한다
function findValueColumn(
  lineText: string,
  lowerKeyword: string,
  style: NewsCodeStyle,
): number {
  const fieldPrefix = style.articleTextLine.exec(lineText)?.[1]
  if (fieldPrefix === undefined) {
    return 0
  }
  return lineText.toLowerCase().indexOf(lowerKeyword, fieldPrefix.length) + 1
}
