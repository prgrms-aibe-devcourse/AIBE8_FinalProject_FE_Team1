import { useEffect, useRef, type ReactNode } from 'react'
import styles from './Dialog.module.css'

// 창 아래쪽 버튼 하나. isPrimary면 파란 버튼(가장 많이 누를 버튼)
export type DialogButton = {
  label: string
  isPrimary?: boolean
  onClick: () => void
}

type DialogProps = {
  // 왼쪽 동그라미 아이콘 종류. info는 파란 i, warning은 노란 !
  icon: 'info' | 'warning'
  title: string
  // [React] ReactNode: 글자뿐 아니라 <p>, <b> 같은 태그도 넣을 수 있는 타입
  children: ReactNode
  buttons: DialogButton[]
  // Esc를 누르거나 창 바깥 어두운 곳을 눌렀을 때
  onClose: () => void
}

// VSCode가 "저장할까요?"처럼 물어볼 때 띄우는 가운데 창 모양.
// 서비스 소개(Run 메뉴)와 회원 탈퇴 확인 창이 같이 쓴다
export function Dialog({
  icon,
  title,
  children,
  buttons,
  onClose,
}: DialogProps) {
  // [React] useRef로 첫 번째 버튼(HTML 요소)을 가리켜 둔다. 창이 열리면 그 버튼에 포커스를 줘서 Enter로 바로 누를 수 있다
  const firstButtonRef = useRef<HTMLButtonElement>(null)

  // [React] useEffect: 창이 화면에 나타난 뒤 실행된다. []라서 열릴 때 한 번만 실행된다
  useEffect(() => {
    firstButtonRef.current?.focus()
  }, [])

  // Esc를 누르면 닫는다. 창이 닫히면 등록한 이벤트를 지운다
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    // [React] return 함수는 창이 화면에서 사라질 때 실행된다
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    // 뒤 화면을 어둡게 덮는 판. 판을 누르면 닫고, 창 안을 누른 것은 판까지 전달되지 않게 막는다
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <i
          className={`codicon codicon-${icon} ${
            icon === 'info' ? styles.infoIcon : styles.warningIcon
          }`}
        />
        <div className={styles.body}>
          <h2 className={styles.title}>{title}</h2>
          <div className={styles.message}>{children}</div>
          <div className={styles.buttons}>
            {/* [React] 배열.map: 버튼마다 <button>을 하나씩 만든다. 첫 번째 버튼에만 ref를 붙인다 */}
            {buttons.map((button, index) => (
              <button
                key={button.label}
                ref={index === 0 ? firstButtonRef : undefined}
                type="button"
                className={
                  button.isPrimary ? styles.primaryButton : styles.button
                }
                onClick={button.onClick}
              >
                {button.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
