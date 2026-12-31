import { useState } from 'react'
import { AddressBar } from './AddressBar'
import { IconButton } from './IconButton'
import { ReportList } from './ReportList'
import type { WorkbenchState } from './useWorkbench'
import styles from './CommunityView.module.css'

type ReportViewProps = {
  workbench: WorkbenchState
}

// 관리자가 글·댓글·채팅 신고를 한곳에서 처리하는 탭 (#390). 계정 메뉴의 Reports로 연다
export function ReportView({ workbench }: ReportViewProps) {
  // [React] useState: 새로고침을 누른 횟수. 늘어나면 신고 목록을 다시 받는다
  const [reloadCount, setReloadCount] = useState(0)
  const reload = () => setReloadCount((count) => count + 1)

  return (
    <div className={styles.communityView}>
      <AddressBar
        path="admin/reports"
        leftButtons={
          <IconButton icon="refresh" label="Reload" onClick={reload} />
        }
      />
      <div className={styles.page}>
        <div className={styles.content}>
          {/* 탭을 연 채로 로그아웃하면 목록을 지운다 */}
          {workbench.isAdmin ? (
            <ReportList
              reloadCount={reloadCount}
              onHandled={() => {
                // 같은 사람이 다음에 받을 제재가 달라지므로 신고 목록도 다시 받는다
                reload()
                workbench.countHandledReport()
              }}
              onError={workbench.notification.show}
            />
          ) : (
            <p className={styles.message}>관리자만 볼 수 있습니다.</p>
          )}
        </div>
      </div>
    </div>
  )
}
