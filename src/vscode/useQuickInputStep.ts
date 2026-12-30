import { useState, type KeyboardEvent } from 'react'
import type { QuickInputStep } from './quickInputStep'

// 로그인·회원가입 선택창의 단계별 동작(키보드, 고르기, 체크).
// VSCode 모양의 QuickInput과 IntelliJ 모양의 StepDialog가 같이 쓴다. 모양은 각자 그린다

// [React] Extract<A, B>: A 중에서 B 모양인 것만 고른 타입. 'pick'을 넣으면 pick 단계만 뜻한다
export type StepProps<Kind extends QuickInputStep['kind']> = {
  step: Extract<QuickInputStep, { kind: Kind }>
  // 서버에 요청을 보내는 동안 true. 두 번 보내지 않게 입력을 막는다
  isBusy: boolean
  onClose: () => void
}

// 항목 고르기 단계. 글자를 치면 이름에 그 글자가 들어간 항목만 남는다. ↑↓로 고르고 Enter
export function usePickStep({ step, isBusy, onClose }: StepProps<'pick'>) {
  // [React] useState: 입력칸 글자와, 지금 파란 줄로 표시된 항목 번호
  const [filter, setFilter] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  // 입력칸 글자가 이름에 들어간 항목만 남긴다 (대소문자 구분 없이). 글자를 칠 때마다 다시 계산된다
  const items = step.items.filter((item) =>
    item.label.toLowerCase().includes(filter.trim().toLowerCase()),
  )

  const changeFilter = (nextFilter: string) => {
    setFilter(nextFilter)
    // 걸러진 목록이 바뀌면 첫 줄부터 다시 고른다
    setActiveIndex(0)
  }

  // 요청 중이 아닐 때만 고른다
  const selectItem = (index: number) => {
    if (!isBusy) {
      // ?.: 걸러진 항목이 없으면(undefined) 아무것도 하지 않는다
      items[index]?.onSelect()
    }
  }

  // 입력칸에서 키를 누를 때마다 실행된다
  // - Esc: 닫기 / ↑↓: 파란 줄을 위아래로 (목록 끝에서 멈춘다) / Enter: 파란 줄 항목 고르기
  // [React] setActiveIndex((index) => ...): 바로 앞 값을 받아 새 값을 만드는 방식. 빠르게 여러 번 눌러도 값이 꼬이지 않는다
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글을 조합하는 중에 누른 키(예: '테스터'의 마지막 글자를 끝내는 Enter)는 건너뛴다.
    // 안 막으면 Enter 한 번에 조합 끝 + 다음 단계가 겹쳐 요청이 두 번 갈 수 있다
    if (event.nativeEvent.isComposing) {
      return
    }
    if (event.key === 'Escape') {
      onClose()
    } else if (event.key === 'ArrowDown') {
      // 브라우저 기본 동작(입력칸 안 커서 이동)을 막는다
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      // 위쪽 화살표는 커서를 맨 앞으로 보내므로 막는다
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      selectItem(activeIndex)
    }
  }

  return {
    filter,
    changeFilter,
    items,
    activeIndex,
    setActiveIndex,
    selectItem,
    handleKeyDown,
  }
}

// 글자 입력 단계. Enter를 누르면 입력값을 넘기고, 다음 단계로 갈지·오류를 띄울지는 부르는 쪽이 정한다
export function useInputStep({ step, isBusy, onClose }: StepProps<'input'>) {
  // [React] useState: 입력칸 글자. 처음 값은 앞에서 쓴 값(← 뒤로 왔을 때) 또는 빈칸
  const [value, setValue] = useState(step.initialValue ?? '')

  // 요청 중이면 무시해서 두 번 보내지 않는다
  const accept = () => {
    if (!isBusy) {
      step.onAccept(value)
    }
  }

  // Esc: 닫기 / Enter: 입력값을 부모에게 넘긴다
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글을 조합하는 중에 누른 키는 건너뛴다 (usePickStep과 같은 까닭)
    if (event.nativeEvent.isComposing) {
      return
    }
    if (event.key === 'Escape') {
      onClose()
    } else if (event.key === 'Enter') {
      accept()
    }
  }

  return { value, setValue, accept, handleKeyDown }
}

// 체크 단계. 필수 항목을 모두 체크해야 OK 버튼이 눌린다 (와이어프레임 P-12b 약관 동의)
export function useCheckStep({ step, isBusy, onClose }: StepProps<'check'>) {
  // [React] useState: 체크한 항목 id 목록. 체크박스를 누를 때마다 바뀌고, OK 버튼이 켜질지 다시 계산된다
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  // 필수 항목이 모두 체크됐고 요청 중이 아닌지. false면 OK 버튼이 흐리게 막힌다
  const canAccept =
    !isBusy &&
    step.items.every((item) => !item.isRequired || checkedIds.includes(item.id))

  // 체크돼 있으면 빼고, 아니면 넣는다
  const toggle = (id: string) => {
    setCheckedIds((ids) =>
      ids.includes(id)
        ? ids.filter((checkedId) => checkedId !== id)
        : [...ids, id],
    )
  }

  // OK: 체크한 목록을 넘긴다
  const accept = () => {
    if (canAccept) {
      step.onAccept(checkedIds)
    }
  }

  // 선택창 안 어디서든 Esc를 누르면 닫는다 (체크박스에 포커스가 있을 때도)
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose()
    }
  }

  return { checkedIds, canAccept, toggle, accept, handleKeyDown }
}
