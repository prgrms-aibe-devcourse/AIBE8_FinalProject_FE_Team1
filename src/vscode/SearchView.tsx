import { useState } from 'react'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import {
  findPathCategories,
  parseNewsSearchQuery,
  searchNewsLines,
  type NewsLineMatch,
} from '../domains/news/searchNews'
import { FileIcon } from './FileIcon'
import { useWorkspaceLayout } from './workspaceLayout'
import { NOT_READY_LABEL } from './notReady'
import styles from './SearchView.module.css'

type SearchViewProps = {
  newsCategories: NewsCategory[]
  // 검색어. 사이드바를 다른 화면으로 바꿨다 돌아와도 남아 있게 Workbench가 들고 있다
  input: string
  onInputChange: (input: string) => void
  onSelectMatch: (match: NewsLineMatch, keyword: string) => void
}

// 한 파일의 결과 묶음
type FileMatches = {
  path: string
  fileName: string
  matches: NewsLineMatch[]
}

// 사이드바 Search (VSCode 검색 모양). Command Palette와 같은 함수로 화면에 받아 둔 기사에서 찾고,
// 결과를 파일별로 묶어 보여준다. 대소문자·단어·정규식 버튼과 Replace 칸은 모양만 있다
export function SearchView({
  newsCategories,
  input,
  onInputChange,
  onSelectMatch,
}: SearchViewProps) {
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

  return (
    <div className={styles.searchView}>
      <div className={styles.inputs}>
        <div className={styles.inputBox}>
          <input
            className={styles.input}
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            placeholder="Search (news/ai:keyword)"
            autoFocus
          />
          <i className="codicon codicon-case-sensitive" title="Match Case" />
          <i className="codicon codicon-whole-word" title="Match Whole Word" />
          <i className="codicon codicon-regex" title="Use Regular Expression" />
        </div>
        <div className={styles.inputBox}>
          <input
            className={styles.input}
            placeholder="Replace"
            title={NOT_READY_LABEL}
            disabled
          />
          <i className="codicon codicon-replace-all" title="Replace All" />
        </div>
      </div>

      {keyword !== '' && (
        <p className={styles.summary}>
          {matchCount === 0
            ? 'No results found.'
            : `${matchCount} ${matchCount === 1 ? 'result' : 'results'} in ${fileMatchesList.length} ${fileMatchesList.length === 1 ? 'file' : 'files'}`}
        </p>
      )}

      <div className={styles.results}>
        {fileMatchesList.map((fileMatches) => {
          const isCollapsed = collapsedPaths.has(fileMatches.path)
          return (
            <div key={fileMatches.path}>
              <button
                type="button"
                className={styles.fileRow}
                onClick={() => toggleFile(fileMatches.path)}
              >
                <i
                  className={`codicon ${isCollapsed ? 'codicon-chevron-right' : 'codicon-chevron-down'}`}
                />
                <FileIcon fileName={fileMatches.fileName} />
                <span>{fileMatches.fileName}</span>
                <span className={styles.folder}>
                  {toFolderPath(fileMatches.path)}
                </span>
                <span className={styles.badge}>
                  {fileMatches.matches.length}
                </span>
              </button>
              {/* [React] 조건 && <컴포넌트>: 접은 파일은 결과 줄을 그리지 않는다 */}
              {!isCollapsed &&
                fileMatches.matches.map((match) => (
                  <button
                    key={match.lineNumber}
                    type="button"
                    className={styles.matchRow}
                    title={`${match.fileName} · Ln ${match.lineNumber}`}
                    onClick={() => onSelectMatch(match, keyword)}
                  >
                    <HighlightedText text={match.lineText} keyword={keyword} />
                  </button>
                ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

type HighlightedTextProps = {
  text: string
  keyword: string
}

// 검색어 앞에 이 글자 수보다 많이 있으면 앞을 줄여 '…'로 보여 준다 (VSCode처럼 검색어가 잘리지 않게)
const MAX_TEXT_BEFORE_MATCH = 16

// 줄 글자에서 검색어 부분만 강조한다 (대소문자 구분 없이)
function HighlightedText({ text: lineText, keyword }: HighlightedTextProps) {
  const text = shortenBeforeMatch(lineText, keyword)
  const lowerText = text.toLowerCase()
  const lowerKeyword = keyword.toLowerCase()
  const parts: { text: string; isMatch: boolean }[] = []
  let start = 0
  let index = lowerText.indexOf(lowerKeyword)
  while (index !== -1) {
    parts.push({ text: text.slice(start, index), isMatch: false })
    parts.push({
      text: text.slice(index, index + keyword.length),
      isMatch: true,
    })
    start = index + keyword.length
    index = lowerText.indexOf(lowerKeyword, start)
  }
  parts.push({ text: text.slice(start), isMatch: false })

  return (
    <span className={styles.lineText}>
      {parts.map((part, partIndex) =>
        part.isMatch ? (
          <mark key={partIndex} className={styles.highlight}>
            {part.text}
          </mark>
        ) : (
          <span key={partIndex}>{part.text}</span>
        ),
      )}
    </span>
  )
}

// 'title: "[샘플] 오픈AI, 기업용 … 출시"' → '…기업용 에이전트 기능 정식 출시"'
function shortenBeforeMatch(text: string, keyword: string): string {
  const matchIndex = text.toLowerCase().indexOf(keyword.toLowerCase())
  if (matchIndex <= MAX_TEXT_BEFORE_MATCH) {
    return text
  }
  return `…${text.slice(matchIndex - MAX_TEXT_BEFORE_MATCH)}`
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
function toFolderPath(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}
