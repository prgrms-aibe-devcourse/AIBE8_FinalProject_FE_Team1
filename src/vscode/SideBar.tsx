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
  extensions: ReactNode
  containers: ReactNode
  // Source Control의 Initialize Repository / Run and Debug의 버튼을 눌렀을 때
  onInitializeRepository: () => void
  onRunAndDebug: () => void
}

const VIEW_TITLES: Record<SideBarView, string> = {
  explorer: 'Explorer',
  search: 'Search',
  'source-control': 'Source Control',
  'run-debug': 'Run and Debug: Run',
  extensions: 'Extensions',
  containers: 'Containers',
}

// 내용이 있는 화면: 탐색기·검색·Extensions(미니게임 목록)·Containers(자유게시판)
const VIEWS_WITH_CONTENT = [
  'explorer',
  'search',
  'extensions',
  'containers',
] as const
type ViewWithContent = (typeof VIEWS_WITH_CONTENT)[number]

function isViewWithContent(view: SideBarView): view is ViewWithContent {
  return (VIEWS_WITH_CONTENT as readonly SideBarView[]).includes(view)
}

// 그 밖의 화면은 VSCode 모양만 보여준다
const PLACEHOLDER_CONTENTS: Record<
  Exclude<SideBarView, ViewWithContent>,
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
}

export function SideBar({
  width,
  activeView,
  explorer,
  search,
  extensions,
  containers,
  onInitializeRepository,
  onRunAndDebug,
}: SideBarProps) {
  return (
    // [React] style={{ ... }}: CSS 값을 코드에서 바로 넣는다. 크기가 바뀔 때마다 다시 그려진다
    <aside className={styles.sideBar} style={{ width }}>
      <div className={styles.title}>
        <span>{VIEW_TITLES[activeView]}</span>
        <i className="codicon codicon-ellipsis" />
      </div>
      {activeView === 'explorer' && explorer}
      {activeView === 'search' && search}
      {activeView === 'extensions' && extensions}
      {activeView === 'containers' && containers}
      {!isViewWithContent(activeView) && (
        <PlaceholderView
          content={PLACEHOLDER_CONTENTS[activeView]}
          onClickButton={
            activeView === 'source-control'
              ? onInitializeRepository
              : onRunAndDebug
          }
        />
      )}
    </aside>
  )
}
