import { useRef } from 'react'

type NameInputProps = {
  className: string
  initialName: string
  onSubmit: (name: string) => void
  onCancel: () => void
}

// 파일 트리 안에서 이름을 적는 칸. 새로 만들 때와 이름을 바꿀 때 쓴다.
// Enter·포커스 이동은 확정, Esc는 취소. 확정 뒤 입력칸이 사라질 때 blur가 한 번 더 오는 것을 막는다
export function NameInput({
  className,
  initialName,
  onSubmit,
  onCancel,
}: NameInputProps) {
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는 저장 칸
  const isFinishedRef = useRef(false)

  const finish = (action: () => void) => {
    if (isFinishedRef.current) {
      return
    }
    isFinishedRef.current = true
    action()
  }

  return (
    // [React] defaultValue: 처음 값만 정해 주고, 그 뒤에 적는 글자는 입력칸이 스스로 기억한다
    <input
      className={className}
      defaultValue={initialName}
      autoFocus
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          finish(() => onSubmit(event.currentTarget.value))
        }
        if (event.key === 'Escape') {
          finish(onCancel)
        }
      }}
      onBlur={(event) => {
        const name = event.currentTarget.value
        finish(() => onSubmit(name))
      }}
    />
  )
}
