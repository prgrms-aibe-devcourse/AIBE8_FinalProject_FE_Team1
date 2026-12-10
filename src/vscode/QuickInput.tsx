import { useState, type KeyboardEvent } from 'react'
import styles from './QuickInput.module.css'

// 고르기 단계의 항목 한 줄
// - description: 이름 오른쪽에 흐리게 보이는 설명
// - onSelect: 눌렀을 때(또는 Enter) 할 일
export type QuickPickItem = {
  label: string
  icon?: string
  description?: string
  onSelect: () => void
}

// 선택창 한 단계. 모든 단계가 위쪽 제목 줄(← 뒤로, 제목, 1/2)을 같이 쓴다
// - pick: 항목 고르기 (입력창에 글자를 치면 항목이 걸러진다)
// - input: 글자 입력. Enter를 누르면 onAccept에 입력값을 넘긴다
type QuickInputStepBase = {
  // 단계마다 다른 이름. 이름이 바뀌면 입력창을 비운다 (아래 key 설명)
  id: string
  title: string
  // 단계 표시. { current: 1, total: 2 } → 제목 오른쪽에 '1/2'
  stepNumber?: { current: number; total: number }
  // 있으면 제목 왼쪽에 ← 버튼이 생긴다
  onBack?: () => void
  // 입력칸 아래 빨간 상자에 보일 오류 메시지
  errorMessage?: string
}

export type QuickInputStep = QuickInputStepBase &
  (
    | { kind: 'pick'; placeholder?: string; items: QuickPickItem[] }
    | {
        kind: 'input'
        placeholder?: string
        // 입력칸 아래 안내 문구 (오류가 없을 때만 보인다)
        prompt?: string
        // 비밀번호처럼 글자를 가려서 보여 줄지
        isPassword?: boolean
        // 처음 입력칸에 넣어 둘 값 (← 뒤로 왔을 때 앞에서 쓴 값)
        initialValue?: string
        onAccept: (value: string) => void
      }
  )

type QuickInputProps = {
  step: QuickInputStep
  // 서버에 요청을 보내는 동안 true. 입력을 막고 위쪽에 진행 막대를 보여 준다
  isBusy?: boolean
  onClose: () => void
}

// VSCode가 계정 로그인 등에 쓰는 화면 위쪽 선택창(Quick Pick) 모양 (와이어프레임 P-11·P-12).
// 어떤 단계를 보여 줄지는 부르는 쪽(로그인·회원가입 흐름)이 정하고, 이 컴포넌트는 지금 단계 하나만 그린다
export function QuickInput({ step, isBusy = false, onClose }: QuickInputProps) {
  return (
    // 뒤 화면을 덮는 투명한 판. 선택창 바깥을 누르면 닫는다
    <div className={styles.overlay} onMouseDown={onClose}>
      <div
        className={styles.quickInput}
        role="dialog"
        aria-label={step.title}
        // 선택창 안을 누른 것은 판까지 전달되지 않게 막는다 (안 막으면 바로 닫힌다)
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className={styles.header}>
          {/* [React] 조건 && 요소: 뒤로 갈 단계가 있을 때만 ← 버튼을 그린다 */}
          {step.onBack && (
            <button
              type="button"
              className={styles.backButton}
              title="Back"
              aria-label="Back"
              onClick={step.onBack}
            >
              <i className="codicon codicon-arrow-left" />
            </button>
          )}
          <span className={styles.title}>{step.title}</span>
          {step.stepNumber && (
            <span className={styles.stepNumber}>
              {step.stepNumber.current}/{step.stepNumber.total}
            </span>
          )}
        </div>
        {/* 요청 중일 때 보이는 얇은 진행 막대 */}
        {isBusy && <div className={styles.progressBar} />}
        {/* [React] key가 바뀌면 React는 안의 컴포넌트를 새로 만든다.
            단계가 바뀔 때마다 입력칸 글자·고른 줄이 처음 상태로 돌아간다 */}
        {step.kind === 'pick' ? (
          <PickStep
            key={step.id}
            step={step}
            isBusy={isBusy}
            onClose={onClose}
          />
        ) : (
          <InputStep
            key={step.id}
            step={step}
            isBusy={isBusy}
            onClose={onClose}
          />
        )}
      </div>
    </div>
  )
}

// [React] Extract<A, B>: A 중에서 B 모양인 것만 고른 타입. 여기서는 pick 단계만 뜻한다
type PickStepProps = {
  step: Extract<QuickInputStep, { kind: 'pick' }>
  isBusy: boolean
  onClose: () => void
}

// 항목 고르기 단계. 글자를 치면 이름에 그 글자가 들어간 항목만 남는다. ↑↓로 고르고 Enter
function PickStep({ step, isBusy, onClose }: PickStepProps) {
  // [React] useState: 입력칸 글자와, 지금 파란 줄로 표시된 항목 번호
  const [filter, setFilter] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const items = step.items.filter((item) =>
    item.label.toLowerCase().includes(filter.trim().toLowerCase()),
  )

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      onClose()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, items.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && !isBusy) {
      items[activeIndex]?.onSelect()
    }
  }

  return (
    <>
      <input
        className={styles.input}
        value={filter}
        placeholder={step.placeholder}
        readOnly={isBusy}
        autoFocus
        onChange={(event) => {
          setFilter(event.target.value)
          // 걸러진 목록이 바뀌면 첫 줄부터 다시 고른다
          setActiveIndex(0)
        }}
        onKeyDown={handleKeyDown}
      />
      {step.errorMessage && (
        <div className={styles.errorMessage} role="alert">
          {step.errorMessage}
        </div>
      )}
      <ul className={styles.list} role="listbox">
        {/* [React] 배열.map: 걸러진 항목마다 <li>를 하나씩 만든다 */}
        {items.map((item, index) => (
          <li
            key={item.label}
            role="option"
            aria-selected={index === activeIndex}
            className={index === activeIndex ? styles.activeItem : styles.item}
            // 마우스를 올린 줄을 파란 줄로 바꾼다 (VSCode와 같다)
            onMouseMove={() => setActiveIndex(index)}
            onClick={() => !isBusy && item.onSelect()}
          >
            {item.icon && <i className={`codicon codicon-${item.icon}`} />}
            <span>{item.label}</span>
            {item.description && (
              <span className={styles.description}>{item.description}</span>
            )}
          </li>
        ))}
        {items.length === 0 && (
          <li className={styles.empty}>No matching results</li>
        )}
      </ul>
    </>
  )
}

type InputStepProps = {
  step: Extract<QuickInputStep, { kind: 'input' }>
  isBusy: boolean
  onClose: () => void
}

// 글자 입력 단계. Enter를 누르면 입력값을 넘기고, 다음 단계로 갈지·오류를 띄울지는 부르는 쪽이 정한다
function InputStep({ step, isBusy, onClose }: InputStepProps) {
  const [value, setValue] = useState(step.initialValue ?? '')

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      onClose()
    } else if (event.key === 'Enter' && !isBusy) {
      step.onAccept(value)
    }
  }

  return (
    <>
      <input
        className={step.errorMessage ? styles.invalidInput : styles.input}
        type={step.isPassword ? 'password' : 'text'}
        value={value}
        placeholder={step.placeholder}
        readOnly={isBusy}
        autoFocus
        // 브라우저가 저장된 아이디·비밀번호 목록을 띄우지 않게 한다 (VSCode 선택창에는 없다)
        autoComplete="off"
        aria-invalid={step.errorMessage !== undefined}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {/* 오류가 있으면 빨간 상자, 없으면 흐린 안내 문구 */}
      {step.errorMessage ? (
        <div className={styles.errorMessage} role="alert">
          {step.errorMessage}
        </div>
      ) : (
        step.prompt && <div className={styles.prompt}>{step.prompt}</div>
      )}
    </>
  )
}
