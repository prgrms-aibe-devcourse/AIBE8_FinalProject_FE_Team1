import { CommandPalette } from '../vscode/CommandPalette'
import type { WorkbenchState } from '../vscode/useWorkbench'
import styles from './SearchEverywhere.module.css'

type SearchEverywhereProps = {
  workbench: WorkbenchState
}

// 맨 위 탭 이름. 결과는 늘 All 하나이고 나머지는 모양만 있다
const INACTIVE_TABS = ['Classes', 'Files', 'Symbols', 'Actions', 'Text']

// Shift를 두 번 누르면 뜨는 전체 검색 창. 찾는 동작은 CommandPalette와 같고 모양만 바꾼다
export function SearchEverywhere({ workbench }: SearchEverywhereProps) {
  return (
    <CommandPalette
      newsCategories={workbench.news.categories}
      onOpenFile={workbench.openFileFromPalette}
      onOpenFileKeepingPalette={workbench.editorTabs.openTab}
      onSelectMatch={workbench.revealSearchMatch}
      onClose={workbench.layout.closeCommandPalette}
      classNames={styles}
      header={
        <div className={styles.tabs} aria-hidden="true">
          <span className={styles.activeTab}>All</span>
          {/* [React] 배열.map: 탭 이름마다 <span>을 하나씩 만든다 */}
          {INACTIVE_TABS.map((tab) => (
            <span key={tab}>{tab}</span>
          ))}
        </div>
      }
    />
  )
}
