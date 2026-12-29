import type { NewsLineMatch } from '../domains/news/searchNews'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { FileIcon } from '../vscode/FileIcon'
import { HighlightedText } from '../vscode/HighlightedText'
import { toFolderPath, useNewsSearch } from '../vscode/useNewsSearch'
import { IdeIcon } from './IdeIcon'
import { ToolWindowAction } from './ToolWindowAction'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './FindToolWindow.module.css'

type FindToolWindowProps = {
  height: number
  newsCategories: NewsCategory[]
  // 검색어. 창을 닫았다 열어도 남아 있게 useWorkbench가 들고 있다
  input: string
  onInputChange: (input: string) => void
  onSelectMatch: (match: NewsLineMatch, keyword: string) => void
  onHide: () => void
}

// 아래쪽 Find 창. VSCode 화면의 Search와 같은 훅으로 찾고, 결과를 파일별 나무 모양으로 보여 준다
export function FindToolWindow({
  height,
  newsCategories,
  input,
  onInputChange,
  onSelectMatch,
  onHide,
}: FindToolWindowProps) {
  const { keyword, fileMatchesList, matchCount, collapsedPaths, toggleFile } =
    useNewsSearch(newsCategories, input)

  return (
    <section
      className={toolWindowStyles.toolWindow}
      style={{ height }}
      aria-label="Find"
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Find</span>
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction icon="hide" label="Hide" onClick={onHide} />
      </div>
      {/* <label>로 감싸면 돋보기를 눌러도 입력칸에 커서가 간다 */}
      <label className={styles.inputRow}>
        <IdeIcon name="search" />
        {/* [React] value + onChange: 글자를 칠 때마다 검색어가 바뀌고 아래 결과가 다시 그려진다 */}
        <input
          className={styles.input}
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder="Search (news/ai:keyword)"
          aria-label="Search news"
          autoFocus
        />
      </label>
      <div className={styles.results}>
        {/* [React] 조건 && 요소: 키워드를 넣었을 때만 결과 개수를 보여 준다 */}
        {keyword !== '' && (
          <p className={styles.summary}>
            {matchCount === 0
              ? 'Nothing found in project files'
              : `${matchCount} ${matchCount === 1 ? 'result' : 'results'}`}
          </p>
        )}
        {/* [React] 배열.map: 파일마다 '파일 줄 + 결과 줄들'을 하나씩 만든다 */}
        {fileMatchesList.map((fileMatches) => {
          const isCollapsed = collapsedPaths.has(fileMatches.path)
          return (
            <div key={fileMatches.path}>
              <button
                type="button"
                className={styles.fileRow}
                aria-expanded={!isCollapsed}
                onClick={() => toggleFile(fileMatches.path)}
              >
                <IdeIcon name={isCollapsed ? 'chevronRight' : 'chevronDown'} />
                <FileIcon fileName={fileMatches.fileName} />
                <span>{fileMatches.fileName}</span>
                <span className={styles.secondary}>
                  {toFolderPath(fileMatches.path)}
                </span>
                <span className={styles.secondary}>
                  {fileMatches.matches.length}{' '}
                  {fileMatches.matches.length === 1 ? 'result' : 'results'}
                </span>
              </button>
              {/* 접은 파일은 결과 줄을 그리지 않는다 */}
              {!isCollapsed &&
                fileMatches.matches.map((match) => (
                  <button
                    key={match.lineNumber}
                    type="button"
                    className={styles.matchRow}
                    onClick={() => onSelectMatch(match, keyword)}
                  >
                    <span className={styles.secondary}>{match.lineNumber}</span>
                    <HighlightedText text={match.lineText} keyword={keyword} />
                  </button>
                ))}
            </div>
          )
        })}
      </div>
    </section>
  )
}
