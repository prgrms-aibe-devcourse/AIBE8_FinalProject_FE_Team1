import styles from './ContainersView.module.css'

type ContainersViewProps = {
  // community 줄을 누르면 게시판 탭을 열고 글 목록을 보여 준다
  onOpenCommunity: () => void
}

// 모양만 있는 컨테이너. 눌러도 아무 일도 일어나지 않는다
const DISGUISE_CONTAINERS = ['mysql', 'redis']
// 접힌 모양만 보여 주는 아래쪽 구역
const COLLAPSED_SECTIONS = ['Images', 'Registries', 'Networks', 'Volumes']

// 사이드바의 Containers 화면. VSCode의 컨테이너 확장처럼 실행 중인 컨테이너 목록을 보여 준다.
// 진짜로 누를 수 있는 것은 게시판을 여는 community 하나다
export function ContainersView({ onOpenCommunity }: ContainersViewProps) {
  return (
    <div className={styles.containersView}>
      <div className={styles.tree}>
        <div className={styles.sectionHeader}>
          <i className="codicon codicon-chevron-down" />
          Containers
        </div>
        <div className={styles.groupRow}>
          <i className="codicon codicon-chevron-down" />
          <i className="codicon codicon-server-environment" />
          teum
          <span className={styles.description}>Compose</span>
        </div>
        <button
          type="button"
          className={styles.containerButton}
          onClick={onOpenCommunity}
        >
          <ContainerLabel name="community" />
        </button>
        {/* [React] map: 배열의 이름마다 한 줄씩 그린다. key는 React가 줄을 구분하는 이름표다 */}
        {DISGUISE_CONTAINERS.map((name) => (
          <div key={name} className={styles.containerRow}>
            <ContainerLabel name={name} />
          </div>
        ))}
      </div>
      {COLLAPSED_SECTIONS.map((section) => (
        <div key={section} className={styles.sectionHeader}>
          <i className="codicon codicon-chevron-right" />
          {section}
        </div>
      ))}
    </div>
  )
}

// 컨테이너 한 줄의 내용: 초록 실행 아이콘 · 이름 · 실행 시간
function ContainerLabel({ name }: { name: string }) {
  return (
    <>
      <i className={`codicon codicon-vm-running ${styles.runningIcon}`} />
      {name}
      <span className={styles.description}>Up 3 hours</span>
    </>
  )
}
