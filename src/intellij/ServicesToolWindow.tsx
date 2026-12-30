import { useState } from 'react'
import { isDoubleClick } from './doubleClick'
import { IdeIcon } from './IdeIcon'
import { ToolWindowAction } from './ToolWindowAction'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './ServicesToolWindow.module.css'

type ServicesToolWindowProps = {
  // 창 높이(px). 위 경계선을 끈 만큼 바뀐다
  height: number
  // community 줄을 더블 클릭하면 자유게시판 탭을 열고 글 목록을 보여 준다
  onOpenCommunity: () => void
  onHide: () => void
}

// 실행 중인 것처럼 보이는 컨테이너. 자유게시판을 여는 community 말고는 모양만 있다
const CONTAINERS = ['community', 'mysql', 'redis']

// 아래쪽 Services 창. VSCode 화면의 Containers(vscode/ContainersView.tsx)와 짝이고, Docker 컨테이너 목록처럼 보인다.
// 진짜 IntelliJ처럼 한 번 누르면 선택만 되고, community를 더블 클릭하거나 Enter를 누르면 자유게시판 탭이 열린다
export function ServicesToolWindow({
  height,
  onOpenCommunity,
  onHide,
}: ServicesToolWindowProps) {
  // [React] useState: 선택된 줄의 이름. 바뀌면 화면을 다시 그려 그 줄의 배경이 파란색이 된다
  const [selectedName, setSelectedName] = useState<string>()

  // 줄을 선택하고, 여는 동작(더블 클릭, Enter)이면서 community 줄이면 게시판도 연다
  const selectContainer = (name: string, shouldOpen: boolean) => {
    setSelectedName(name)
    if (shouldOpen && name === 'community') {
      onOpenCommunity()
    }
  }

  return (
    <section
      className={toolWindowStyles.toolWindow}
      style={{ height }}
      aria-label="Services"
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Services</span>
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction icon="hide" label="Hide" onClick={onHide} />
      </div>
      <div className={styles.body}>
        <div className={styles.tree}>
          {/* 묶음 제목 두 줄은 모양만 있고 접히지 않는다 */}
          <div className={styles.dockerRow}>
            <IdeIcon name="chevronDown" />
            <IdeIcon name="services" />
            Docker
          </div>
          <div className={styles.composeRow}>
            <IdeIcon name="chevronDown" />
            <IdeIcon name="dependencies" />
            Docker Compose: teum
          </div>
          <ul className={styles.list}>
            {/* [React] 배열.map: 컨테이너마다 한 줄씩 만든다. key는 React가 줄을 구분하는 값 */}
            {CONTAINERS.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  className={
                    name === selectedName ? styles.selectedRow : styles.row
                  }
                  aria-current={name === selectedName}
                  onClick={(event) =>
                    selectContainer(name, isDoubleClick(event.detail))
                  }
                  // [React] onKeyDown: 키보드를 눌렀을 때. 스페이스는 브라우저가 한 번 누른 것으로 바꿔 줘서 선택만 된다
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      selectContainer(name, true)
                    }
                  }}
                >
                  <IdeIcon name="run" />
                  {name}
                  <span className={styles.secondary}>Up 3 hours</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className={styles.guide}>
          community를 더블 클릭하면 자유게시판이 열립니다.
        </p>
      </div>
    </section>
  )
}
