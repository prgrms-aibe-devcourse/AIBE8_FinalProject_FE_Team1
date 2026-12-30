import type { ReactNode } from 'react'
import type { QuickInputStep } from '../vscode/quickInputStep'
import {
  useCheckStep,
  useInputStep,
  usePickStep,
  type StepProps,
} from '../vscode/useQuickInputStep'
import styles from './StepDialog.module.css'

type StepDialogProps = {
  // 지금 보여 줄 단계. 부모가 다른 단계를 넘기면 화면이 그 단계로 바뀐다
  step: QuickInputStep
  // 서버에 요청을 보내는 동안 true. 입력을 막고 위쪽에 진행 막대를 보여 준다
  isBusy: boolean
  // 창을 닫을 때 (Esc, Cancel, 바깥 클릭)
  onClose: () => void
}

// 로그인과 회원가입 창. VSCode 화면의 QuickInput과 단계, 키보드 동작이 같고 IntelliJ의 가운데 창 모양으로 그린다.
// 어떤 단계를 보여 줄지는 부르는 쪽(로그인, 회원가입 흐름)이 정한다
export function StepDialog({ step, isBusy, onClose }: StepDialogProps) {
  return (
    // 뒤 화면을 덮는 투명한 판. 창 바깥을 누르면 닫는다
    <div className={styles.overlay} onMouseDown={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        // 창 안을 누른 것은 판까지 전달되지 않게 막는다 (안 막으면 바로 닫힌다)
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.titleBar}>
          <span className={styles.title}>{step.title}</span>
          {/* [React] 조건 && 요소: 여러 단계 중 몇 번째인지 있을 때만 '1/5'처럼 그린다 */}
          {step.stepNumber && (
            <span className={styles.stepNumber}>
              {step.stepNumber.current}/{step.stepNumber.total}
            </span>
          )}
        </header>
        {/* 요청 중일 때 보이는 얇은 진행 막대 */}
        {isBusy && <div className={styles.progressBar} />}
        {/* [React] 단계 종류(pick, input, check)에 맞는 화면 하나만 그린다.
            [React] key가 바뀌면 React는 안의 컴포넌트를 새로 만든다. 단계가 바뀔 때마다 입력칸이 처음 상태로 돌아간다 */}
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

// 항목 고르기 단계. 글자를 치면 이름에 그 글자가 들어간 항목만 남는다. ↑↓로 고르고 Enter
function PickStep(props: StepProps<'pick'>) {
  const { step, isBusy, onClose } = props
  const { filter, changeFilter, items, activeIndex, ...pick } =
    usePickStep(props)

  return (
    <>
      <div className={styles.body}>
        {/* [React] value + onChange: 입력칸 글자를 state(filter)와 묶는다. 글자를 치면 목록이 다시 그려진다 */}
        <input
          className={styles.input}
          value={filter}
          placeholder={step.placeholder}
          aria-label={step.placeholder}
          readOnly={isBusy}
          autoFocus
          onChange={(event) => changeFilter(event.target.value)}
          onKeyDown={pick.handleKeyDown}
        />
        <ErrorMessage message={step.errorMessage} />
        <ul className={styles.list} role="listbox">
          {/* [React] 배열.map: 걸러진 항목마다 <li>를 하나씩 만든다 */}
          {items.map((item, index) => (
            <li
              key={item.label}
              role="option"
              aria-selected={index === activeIndex}
              className={
                index === activeIndex ? styles.activeItem : styles.item
              }
              // 마우스를 올린 줄을 파란 줄로 바꾸고, 누르면 고른다
              onMouseMove={() => pick.setActiveIndex(index)}
              onClick={() => pick.selectItem(index)}
            >
              <span>{item.label}</span>
              {item.description && (
                <span className={styles.description}>{item.description}</span>
              )}
            </li>
          ))}
          {/* 걸러서 남은 항목이 없으면 안내 한 줄 */}
          {items.length === 0 && (
            <li className={styles.empty}>Nothing found</li>
          )}
        </ul>
      </div>
      <Buttons
        onBack={step.onBack}
        onCancel={onClose}
        canAccept={!isBusy && items.length > 0}
        onAccept={() => pick.selectItem(activeIndex)}
      />
    </>
  )
}

// 글자 입력 단계. 입력칸 위에 이름을 적고, 아래에 안내나 오류를 보여 준다
function InputStep(props: StepProps<'input'>) {
  const { step, isBusy, onClose } = props
  const { value, setValue, accept, handleKeyDown } = useInputStep(props)

  return (
    <>
      <div className={styles.body}>
        {/* <label>로 감싸면 글자를 눌러도 입력칸에 커서가 간다 */}
        <label className={styles.field}>
          <span>{step.placeholder}</span>
          <input
            className={step.errorMessage ? styles.invalidInput : styles.input}
            type={step.isPassword ? 'password' : 'text'}
            value={value}
            readOnly={isBusy}
            autoFocus
            // 브라우저가 저장된 아이디와 비밀번호 목록을 띄우지 않게 한다
            autoComplete="off"
            aria-invalid={step.errorMessage !== undefined}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </label>
        <ErrorMessage message={step.errorMessage} />
        {/* 오류가 없고 안내 문구가 있을 때만 흐린 글자로 보여 준다 */}
        {!step.errorMessage && step.prompt && (
          <div className={styles.prompt}>{step.prompt}</div>
        )}
      </div>
      <Buttons
        onBack={step.onBack}
        onCancel={onClose}
        canAccept={!isBusy}
        onAccept={accept}
      />
    </>
  )
}

// 체크 단계(약관 동의). 필수 항목을 모두 체크해야 OK 버튼이 눌린다
function CheckStep(props: StepProps<'check'>) {
  const { step, isBusy, onClose } = props
  const { checkedIds, canAccept, toggle, accept, handleKeyDown } =
    useCheckStep(props)

  return (
    <div onKeyDown={handleKeyDown}>
      <div className={styles.body}>
        <ul className={styles.checks}>
          {step.items.map((item, index) => (
            <li key={item.id} className={styles.check}>
              <label className={styles.checkLabel}>
                <input
                  type="checkbox"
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
              {/* 줄 오른쪽 글자 버튼(열어 보기). 있을 때만 그린다 */}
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
        <ErrorMessage message={step.errorMessage} />
      </div>
      <Buttons
        onBack={step.onBack}
        onCancel={onClose}
        canAccept={canAccept}
        onAccept={accept}
      />
    </div>
  )
}

// 빨간 오류 글자. 오류가 없으면 아무것도 그리지 않는다
function ErrorMessage({ message }: { message: string | undefined }): ReactNode {
  return (
    message && (
      <div className={styles.errorMessage} role="alert">
        {message}
      </div>
    )
  )
}

type ButtonsProps = {
  // 뒤로 갈 단계가 있을 때만 있다
  onBack: (() => void) | undefined
  onCancel: () => void
  // false면 OK가 흐려지고 눌리지 않는다
  canAccept: boolean
  onAccept: () => void
}

// 창 아래쪽 버튼 줄. Back은 왼쪽, Cancel과 OK는 오른쪽에 둔다
function Buttons({ onBack, onCancel, canAccept, onAccept }: ButtonsProps) {
  return (
    <footer className={styles.buttons}>
      {onBack && (
        <button type="button" className={styles.backButton} onClick={onBack}>
          Back
        </button>
      )}
      <button type="button" className={styles.button} onClick={onCancel}>
        Cancel
      </button>
      <button
        type="button"
        className={styles.primaryButton}
        disabled={!canAccept}
        onClick={onAccept}
      >
        OK
      </button>
    </footer>
  )
}
