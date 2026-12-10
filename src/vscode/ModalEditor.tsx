import { useEffect, useRef, useState, type ReactNode } from 'react'
import styles from './ModalEditor.module.css'

// [React] props: 부모(Workbench)가 넘겨주는 값
type ModalEditorProps = {
  // 제목 줄 왼쪽 아이콘 (Codicon 이름, 예: settings-gear, account)
  icon: string
  title: string
  // [React] children: <ModalEditor>...</ModalEditor> 사이에 넣은 내용 (설정 목록, 마이페이지)
  children: ReactNode
  // × 버튼, Esc, 바깥 클릭
  onClose: () => void
}

// VSCode Profiles 편집 창처럼 화면 위에 크게 뜨는 모달 (#134).
// 설정과 마이페이지가 같이 쓴다. 제목 줄 오른쪽에 최대화·닫기 버튼이 있다
export function ModalEditor({
  icon,
  title,
  children,
  onClose,
}: ModalEditorProps) {
  // [React] useState: 최대화했는지. true면 여백 없이 창 전체를 덮는다
  const [isMaximized, setIsMaximized] = useState(false)
  // [React] useRef: 모달 창(HTML 요소)을 가리킨다. 열리자마자 이 창에 포커스를 줘서 Esc를 바로 받을 수 있게 한다
  const modalRef = useRef<HTMLDivElement>(null)

  // [React] useEffect + []: 모달이 화면에 나타난 뒤 한 번 실행된다
  useEffect(() => {
    modalRef.current?.focus()
  }, [])

  return (
    // 뒤 화면을 어둡게 덮는 판. 판을 누르면 닫고, 창 안을 누른 것은 판까지 전달되지 않게 막는다
    <div className={styles.backdrop} onMouseDown={onClose}>
      <div
        ref={modalRef}
        className={isMaximized ? styles.maximizedModal : styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        // tabIndex={-1}: 창 안의 빈 곳을 눌러도 포커스가 창에 남는다 (Esc가 계속 먹는다)
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        // [React] onKeyDown: 창 안 어디에 포커스가 있든 Esc를 누르면 닫는다.
        // 창 위에 뜬 확인 창(Dialog)은 자기가 먼저 Esc를 받아 여기까지 오지 않게 막는다
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onClose()
          }
        }}
      >
        <div className={styles.titleBar}>
          <i className={`codicon codicon-${icon}`} />
          <span className={styles.title}>{title}</span>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.actionButton}
              title={isMaximized ? 'Restore' : 'Maximize'}
              aria-label={isMaximized ? 'Restore' : 'Maximize'}
              onClick={() => setIsMaximized(!isMaximized)}
            >
              {/* [React] 조건 ? A : B: 최대화 상태면 '원래 크기로' 아이콘, 아니면 '최대화' 아이콘 */}
              <i
                className={`codicon codicon-${isMaximized ? 'screen-normal' : 'screen-full'}`}
              />
            </button>
            <button
              type="button"
              className={styles.actionButton}
              title="Close (Escape)"
              aria-label="Close"
              onClick={onClose}
            >
              <i className="codicon codicon-close" />
            </button>
          </div>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}
