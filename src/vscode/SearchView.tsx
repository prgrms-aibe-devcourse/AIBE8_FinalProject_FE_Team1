import type { NewsLineMatch } from '../domains/news/searchNews'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { FileIcon } from './FileIcon'
import { HighlightedText } from './HighlightedText'
import { toFolderPath, useNewsSearch } from './useNewsSearch'
import { IconButton } from './IconButton'
import styles from './SearchView.module.css'

type SearchViewProps = {
  newsCategories: NewsCategory[]
  // 검색어. 사이드바를 다른 화면으로 바꿨다 돌아와도 남아 있게 Workbench가 들고 있다
  input: string
  onInputChange: (input: string) => void
  onSelectMatch: (match: NewsLineMatch, keyword: string) => void
  // 아직 없는 검색 옵션을 눌렀을 때
  onNotReady: () => void
}

// 사이드바 Search (VSCode 검색 모양). Command Palette와 같은 함수로 화면에 받아 둔 기사에서 찾고,
// 결과를 파일별로 묶어 보여준다. 대소문자·단어·정규식 옵션은 아직 없어서 누르면 개발 중 알림이 뜬다
export function SearchView({
  newsCategories,
  input,
  onInputChange,
  onSelectMatch,
  onNotReady,
}: SearchViewProps) {
  const { keyword, fileMatchesList, matchCount, collapsedPaths, toggleFile } =
    useNewsSearch(newsCategories, input)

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
          <IconButton
            icon="case-sensitive"
            label="Match Case"
            onClick={onNotReady}
          />
          <IconButton
            icon="whole-word"
            label="Match Whole Word"
            onClick={onNotReady}
          />
          <IconButton
            icon="regex"
            label="Use Regular Expression"
            onClick={onNotReady}
          />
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
