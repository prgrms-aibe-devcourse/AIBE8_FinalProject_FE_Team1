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

// 체크 단계의 항목 한 줄 (예: 이용약관 동의)
// - isRequired: 꼭 체크해야 OK를 누를 수 있다
// - action: 줄 오른쪽 글자 버튼 (예: '열어 보기' → 약관 탭)
export type QuickCheckItem = {
  id: string
  label: string
  isRequired?: boolean
  action?: { label: string; onClick: () => void }
}

// 선택창 한 단계. 모든 단계가 위쪽 제목 줄(← 뒤로, 제목, 1/2)을 같이 쓴다
// - pick: 항목 고르기 (입력창에 글자를 치면 항목이 걸러진다)
// - input: 글자 입력. Enter를 누르면 onAccept에 입력값을 넘긴다
// - check: 체크박스 여러 개 + OK 버튼 (VSCode Quick Pick의 여러 개 고르기 모양)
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
    | {
        kind: 'check'
        items: QuickCheckItem[]
        // OK를 누르면 체크한 항목 id 목록을 넘긴다
        onAccept: (checkedIds: string[]) => void
      }
  )

// [React] props: 부모(Workbench)가 이 컴포넌트에 넘겨주는 값
type QuickInputProps = {
  // 지금 보여 줄 단계. 부모가 다른 단계를 넘기면 화면이 그 단계로 바뀐다
  step: QuickInputStep
  // 서버에 요청을 보내는 동안 true. 입력을 막고 위쪽에 진행 막대를 보여 준다
  isBusy?: boolean
  // 선택창을 닫을 때 (Esc, 바깥 클릭)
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
        {/* [React] 조건 && 요소를 세 번: 단계 종류(pick·input·check)에 맞는 화면 하나만 그린다 */}
        {/* [React] key가 바뀌면 React는 안의 컴포넌트를 새로 만든다.
            단계가 바뀔 때마다 입력칸 글자·고른 줄·체크가 처음 상태로 돌아간다 */}
        {step.kind === 'pick' && (
          <PickStep
            key={step.id}
            step={step}
            isBusy={isBusy}
            onClose={onClose}
          />
        )}
        {step.kind === 'input' && (
          <InputStep
            key={step.id}
            step={step}
            isBusy={isBusy}
            onClose={onClose}
          />
        )}
        {step.kind === 'check' && (
          <CheckStep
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
  // 입력칸 글자가 이름에 들어간 항목만 남긴다 (대소문자 구분 없이). 글자를 칠 때마다 다시 계산된다
  const items = step.items.filter((item) =>
    item.label.toLowerCase().includes(filter.trim().toLowerCase()),
  )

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
    } else if (event.key === 'Enter' && !isBusy) {
      // ?.: 걸러진 항목이 없으면(undefined) 아무것도 하지 않는다
      items[activeIndex]?.onSelect()
    }
  }

  return (
    <>
      {/* [React] value + onChange: 입력칸 글자를 state(filter)와 묶는다. 글자를 치면 filter가 바뀌고 목록이 다시 그려진다 */}
      <input
        className={styles.input}
        value={filter}
        placeholder={step.placeholder}
        readOnly={isBusy}
        // 선택창이 열리자마자 바로 칠 수 있게 입력칸에 커서를 둔다
        autoFocus
        onChange={(event) => {
          setFilter(event.target.value)
          // 걸러진 목록이 바뀌면 첫 줄부터 다시 고른다
          setActiveIndex(0)
        }}
        onKeyDown={handleKeyDown}
      />
      {/* [React] 조건 && 요소: 오류 메시지가 있을 때만 빨간 상자를 그린다 */}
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
            // 요청 중이 아닐 때만 고른다
            onClick={() => !isBusy && item.onSelect()}
          >
            {item.icon && <i className={`codicon codicon-${item.icon}`} />}
            <span>{item.label}</span>
            {item.description && (
              <span className={styles.description}>{item.description}</span>
            )}
          </li>
        ))}
        {/* 걸러서 남은 항목이 없으면 안내 한 줄 */}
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
  // [React] useState: 입력칸 글자. 처음 값은 앞에서 쓴 값(← 뒤로 왔을 때) 또는 빈칸
  const [value, setValue] = useState(step.initialValue ?? '')

  // Esc: 닫기 / Enter: 입력값을 부모에게 넘긴다 (요청 중이면 무시해서 두 번 보내지 않는다)
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글을 조합하는 중에 누른 키(예: '테스터'의 마지막 글자를 끝내는 Enter)는 건너뛴다.
    // 안 막으면 Enter 한 번에 조합 끝 + 다음 단계가 겹쳐 요청이 두 번 갈 수 있다
    if (event.nativeEvent.isComposing) {
      return
    }
    if (event.key === 'Escape') {
      onClose()
    } else if (event.key === 'Enter' && !isBusy) {
      step.onAccept(value)
    }
  }

  return (
    <>
      {/* 오류가 있으면 입력칸 테두리를 빨간색(invalidInput)으로 바꾼다 */}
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
      {/* [React] 조건 ? A : B: 오류가 있으면 빨간 상자, 없으면 흐린 안내 문구(안내 문구가 있을 때만) */}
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

type CheckStepProps = {
  step: Extract<QuickInputStep, { kind: 'check' }>
  isBusy: boolean
  onClose: () => void
}

// 체크 단계. 필수 항목을 모두 체크해야 OK 버튼이 눌린다 (와이어프레임 P-12b 약관 동의)
function CheckStep({ step, isBusy, onClose }: CheckStepProps) {
  // [React] useState: 체크한 항목 id 목록. 체크박스를 누를 때마다 바뀌고, OK 버튼이 켜질지 다시 계산된다
  const [checkedIds, setCheckedIds] = useState<string[]>([])
  // 필수 항목이 모두 체크됐는지. false면 OK 버튼이 흐리게 막힌다
  const canAccept = step.items.every(
    (item) => !item.isRequired || checkedIds.includes(item.id),
  )

  // 체크돼 있으면 빼고, 아니면 넣는다
  const toggle = (id: string) => {
    setCheckedIds((ids) =>
      ids.includes(id)
        ? ids.filter((checkedId) => checkedId !== id)
        : [...ids, id],
    )
  }

  // OK: 요청 중이 아니고 필수를 다 체크했을 때만 체크한 목록을 넘긴다
  const accept = () => {
    if (canAccept && !isBusy) {
      step.onAccept(checkedIds)
    }
  }

  return (
    // 선택창 안 어디서든 Esc를 누르면 닫는다 (체크박스에 포커스가 있을 때도)
    <div
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          onClose()
        }
      }}
    >
      <ul className={styles.list}>
        {/* [React] 배열.map: 항목마다 체크박스 줄을 하나씩 만든다 */}
        {step.items.map((item, index) => (
          <li key={item.id} className={styles.item}>
            {/* <label>로 감싸면 글자를 눌러도 체크박스가 눌린다 */}
            <label className={styles.checkLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={checkedIds.includes(item.id)}
                disabled={isBusy}
                // 첫 번째 체크박스에 바로 포커스 → Space로 체크, Tab으로 다음 칸
                autoFocus={index === 0}
                onChange={() => toggle(item.id)}
              />
              <span>{item.label}</span>
              {item.isRequired && (
                <span className={styles.description}>(필수)</span>
              )}
            </label>
            {/* 줄 오른쪽 글자 버튼. 있을 때만 그린다 */}
            {item.action && (
              <button
                type="button"
                className={styles.linkButton}
                onClick={item.action.onClick}
              >
                {item.action.label}
              </button>
            )}
          </li>
        ))}
      </ul>
      {step.errorMessage && (
        <div className={styles.errorMessage} role="alert">
          {step.errorMessage}
        </div>
      )}
      <div className={styles.buttons}>
        <button
          type="button"
          className={styles.okButton}
          disabled={!canAccept || isBusy}
          onClick={accept}
        >
          OK
        </button>
      </div>
    </div>
  )
}
