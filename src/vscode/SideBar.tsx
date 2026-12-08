import { PlaceholderView, type PlaceholderViewContent } from './PlaceholderView'
import type { ReactNode } from 'react'
import type { SideBarView } from './useWorkbenchLayout'
import styles from './SideBar.module.css'

type SideBarProps = {
  // 사이드바 너비(px). Workbench가 경계선을 끈 만큼 바꿔서 넘겨준다
  width: number
  activeView: SideBarView
  explorer: ReactNode
  search: ReactNode
}

const VIEW_TITLES: Record<SideBarView, string> = {
  explorer: 'Explorer',
  search: 'Search',
  'source-control': 'Source Control',
  'run-debug': 'Run and Debug: Run',
  extensions: 'Extensions',
  containers: 'Containers',
}

// 탐색기·검색 외의 화면은 VSCode 모양만 보여준다
const PLACEHOLDER_CONTENTS: Record<
  Exclude<SideBarView, 'explorer' | 'search'>,
  PlaceholderViewContent
> = {
  'source-control': {
    message: 'The folder currently open doesn’t have a git repository.',
    buttonLabel: 'Initialize Repository',
  },
  'run-debug': {
    message: 'Open a file which can be debugged or run.',
    buttonLabel: 'Run and Debug',
  },
  extensions: { inputPlaceholder: 'Search Extensions in Marketplace' },
  containers: { message: 'No containers are running.' },
}

export function SideBar({ width, activeView, explorer, search }: SideBarProps) {
  return (
    // [React] style={{ ... }}: CSS 값을 코드에서 바로 넣는다. 크기가 바뀔 때마다 다시 그려진다
    <aside className={styles.sideBar} style={{ width }}>
      <div className={styles.title}>
        <span>{VIEW_TITLES[activeView]}</span>
        <i className="codicon codicon-ellipsis" />
      </div>
      {activeView === 'explorer' && explorer}
      {activeView === 'search' && search}
      {activeView !== 'explorer' && activeView !== 'search' && (
        <PlaceholderView content={PLACEHOLDER_CONTENTS[activeView]} />
      )}
    </aside>
  )
}
