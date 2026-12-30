import { useState, type ReactNode } from 'react'
import { Command } from 'cmdk'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import {
  findPathCandidates,
  findPathCategories,
  parseNewsSearchQuery,
  searchNewsLines,
  toNewsSearchPath,
  type NewsLineMatch,
} from '../domains/news/searchNews'
import { FileIcon } from './FileIcon'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './CommandPalette.module.css'

type CommandPaletteProps = {
  newsCategories: NewsCategory[]
  onOpenFile: (path: string) => void
  // 경로 후보를 고르면 파일만 열고 Command Palette는 닫지 않는다 (입력창에 'news/ai:'가 남는다)
  onOpenFileKeepingPalette: (path: string) => void
  onSelectMatch: (match: NewsLineMatch, keyword: string) => void
  onClose: () => void
  // 모양(CSS 클래스 묶음)과 입력창 위에 넣을 것. IntelliJ 화면이 Search Everywhere 모양으로 바꿀 때만 넘긴다
  classNames?: Record<string, string>
  header?: ReactNode
}

// cmdk는 이 컴포넌트에서만 쓴다 (CLEAN_CODE.md 6. 외부 코드와의 경계).
// 입력이 비면 파일 목록, 경로(news/ai)면 파일 후보, 키워드가 있으면 키워드가 들어간 기사 줄 목록을 보여준다 (와이어프레임 P-04)
export function CommandPalette({
  newsCategories,
  onOpenFile,
  onOpenFileKeepingPalette,
  onSelectMatch,
  onClose,
  classNames = styles,
  header,
}: CommandPaletteProps) {
  // 지금 폴더 구조 테마의 파일 배치 (파일 경로·이름을 여기서 계산한다)
  const layout = useWorkspaceLayout()
  // [React] useState: 입력창 글자. 경로 후보를 고르면 'news/ai:'로 바꿔 넣는다
  const [input, setInput] = useState('')
  const { path, keyword } = parseNewsSearchQuery(input)
  // 키워드를 찾을 파일: 경로가 있으면 그 파일만, 없으면 모든 뉴스 파일
  const searchCategories =
    path === undefined
      ? newsCategories
      : findPathCategories(newsCategories, path)
  const matches = searchNewsLines(
    searchCategories,
    keyword,
    layout.newsFilePath,
  )
  const isInputEmpty = input.trim() === ''
  // 경로만 입력했을 때(키워드 전) 보여 줄 파일 후보
  const pathCandidates =
    path !== undefined && keyword === ''
      ? findPathCandidates(newsCategories, path)
      : []

  // 경로 후보를 고르면 파일을 열고, 입력창에 'news/ai:'를 남겨 바로 키워드를 이어 칠 수 있게 한다
  const selectPathCandidate = (category: NewsCategory) => {
    onOpenFileKeepingPalette(layout.newsFilePath(category))
    setInput(`${toNewsSearchPath(category)}:`)
  }

  return (
    <div className={classNames.overlay} onMouseDown={onClose}>
      <Command
        className={classNames.palette}
        shouldFilter={false}
        label="Search news"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onClose()
          }
        }}
      >
        {header}
        <Command.Input
          className={classNames.input}
          value={input}
          onValueChange={setInput}
          placeholder="Search news by keyword or path (news/ai:keyword)"
          autoFocus
        />
        <Command.List className={classNames.list}>
          <Command.Empty className={classNames.empty}>
            No matching results
          </Command.Empty>

          {isInputEmpty &&
            newsCategories.map((category) => (
              <Command.Item
                key={category.fileName}
                value={category.fileName}
                className={classNames.item}
                onSelect={() => onOpenFile(layout.newsFilePath(category))}
              >
                <FileIcon fileName={layout.newsFileName(category)} />
                <span>{layout.newsFileName(category)}</span>
                {/* VSCode처럼 파일이 있는 폴더 경로를 흐리게 보여 준다 */}
                <span className={classNames.description}>
                  {layout.newsFolderPath}
                </span>
              </Command.Item>
            ))}

          {pathCandidates.map((category) => (
            <Command.Item
              key={category.fileName}
              value={toNewsSearchPath(category)}
              className={classNames.item}
              onSelect={() => selectPathCandidate(category)}
            >
              <FileIcon fileName={layout.newsFileName(category)} />
              <span>{toNewsSearchPath(category)}</span>
              <span className={classNames.description}>{category.name}</span>
            </Command.Item>
          ))}

          {matches.map((match) => (
            <Command.Item
              key={`${match.path}:${match.lineNumber}`}
              value={`${match.path}:${match.lineNumber}`}
              className={classNames.item}
              onSelect={() => onSelectMatch(match, keyword)}
            >
              <FileIcon fileName={match.fileName} />
              <span className={classNames.lineText}>{match.lineText}</span>
              <span className={classNames.description}>
                {match.path} · Ln {match.lineNumber}
              </span>
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </div>
  )
}
