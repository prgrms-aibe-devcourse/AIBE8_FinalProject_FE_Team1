import { useState } from 'react'
import {
  findPathCategories,
  parseNewsSearchQuery,
  searchNewsLines,
  type NewsLineMatch,
} from '../domains/news/searchNews'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { useWorkspaceLayout } from './workspaceLayout'

// 한 파일의 결과 묶음
type FileMatches = {
  path: string
  fileName: string
  matches: NewsLineMatch[]
}

// 화면에 받아 둔 기사에서 검색어를 찾아 파일별로 묶는다. Command Palette와 같은 함수로 찾는다.
// VSCode 화면의 Search와 IntelliJ 화면의 Find 창이 같이 쓴다
export function useNewsSearch(newsCategories: NewsCategory[], input: string) {
  // [React] useState: 접어 둔 파일 경로들. 파일 줄을 누르면 접고 펼친다
  const [collapsedPaths, setCollapsedPaths] = useState<Set<string>>(new Set())
  // 지금 폴더 구조 테마의 파일 배치 (결과의 파일 경로를 여기서 계산한다)
  const layout = useWorkspaceLayout()
  // Command Palette와 같은 규칙: 'news/ai:엔비디아'면 그 파일에서만, '엔비디아'면 모든 뉴스 파일에서
  const { path, keyword } = parseNewsSearchQuery(input)
  const searchCategories =
    path === undefined
      ? newsCategories
      : findPathCategories(newsCategories, path)
  const fileMatchesList = groupByFile(
    searchNewsLines(
      searchCategories,
      keyword,
      layout.newsFilePath,
      Number.POSITIVE_INFINITY,
    ),
  )
  const matchCount = fileMatchesList.reduce(
    (count, fileMatches) => count + fileMatches.matches.length,
    0,
  )

  const toggleFile = (path: string) => {
    const nextPaths = new Set(collapsedPaths)
    if (nextPaths.has(path)) {
      nextPaths.delete(path)
    } else {
      nextPaths.add(path)
    }
    setCollapsedPaths(nextPaths)
  }

  return { keyword, fileMatchesList, matchCount, collapsedPaths, toggleFile }
}

// 결과 줄을 파일별로 묶는다. 파일 순서는 처음 나온 순서 그대로
function groupByFile(matches: NewsLineMatch[]): FileMatches[] {
  const groups = new Map<string, FileMatches>()
  matches.forEach((match) => {
    const group = groups.get(match.path) ?? {
      path: match.path,
      fileName: match.fileName,
      matches: [],
    }
    group.matches.push(match)
    groups.set(match.path, group)
  })
  return [...groups.values()]
}

// 'src/news/ai.tsx' → 'src/news'
export function toFolderPath(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}
