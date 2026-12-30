import { useLayoutEffect, useRef } from 'react'
import { FileKindIcon } from './FileKindIcon'
import { IdeIcon } from './IdeIcon'
import type { RunConfiguration } from './runConfigurations'
import { ToolWindowAction } from './ToolWindowAction'
import type { RunProcess } from './useRunProcess'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './RunToolWindow.module.css'

type RunToolWindowProps = {
  // 창 높이(px). 위 경계선을 끈 만큼 바뀐다
  height: number
  // 로그 글자 크기(px). 설정의 에디터 Font Size를 그대로 따라간다
  fontSize: number
  configuration: RunConfiguration
  runProcess: RunProcess
  onHide: () => void
}

// 맨 아래에서 이만큼(px) 안쪽이면 맨 아래를 보고 있는 것으로 본다
const BOTTOM_THRESHOLD_PX = 20

// 글자 크기에 곱하면 로그 한 줄의 높이가 된다. IntelliJ 콘솔은 기본 글자 13px에서 한 줄이 22px이다
const LINE_HEIGHT_RATIO = 22 / 13

// 아래쪽 Run 창. 실행 버튼을 누르면 열리고, 서버가 켜지는 것처럼 보이는 로그가 나온다.
// 실행 상태와 로그는 useRunProcess가 들고 있어서 창을 닫았다 열어도 남아 있다
export function RunToolWindow({
  height,
  fontSize,
  configuration,
  runProcess,
  onHide,
}: RunToolWindowProps) {
  const { isRunning, hasRun, lines } = runProcess
  // [React] useRef: 화면의 요소를 직접 가리킨다. 스크롤을 옮기는 데 쓴다
  const consoleRef = useRef<HTMLDivElement>(null)
  // 맨 아래를 보고 있는지. 위로 올려 보는 중이면 새 줄이 나와도 스크롤을 옮기지 않는다
  const isAtBottomRef = useRef(true)

  // [React] useLayoutEffect + [lines.length, fontSize]: 새 줄을 넣거나 글자 크기를 바꾼 직후, 눈에 보이기 전에 실행된다.
  // 창을 다시 열 때도 한 번 실행된다
  useLayoutEffect(() => {
    // 재시작해서 로그가 비었으면, 위로 올려 보던 중이었어도 다시 맨 아래를 따라간다
    if (lines.length === 0) {
      isAtBottomRef.current = true
    }
    const console = consoleRef.current
    if (console !== null && isAtBottomRef.current) {
      console.scrollTop = console.scrollHeight
    }
  }, [lines.length, fontSize])

  const rememberScroll = () => {
    const console = consoleRef.current
    if (console !== null) {
      isAtBottomRef.current =
        console.scrollHeight - console.scrollTop - console.clientHeight <=
        BOTTOM_THRESHOLD_PX
    }
  }

  return (
    <section
      className={toolWindowStyles.toolWindow}
      style={{ height }}
      aria-label="Run"
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Run</span>
        <span className={styles.configurationTab}>
          <FileKindIcon kind={configuration.kind} />
          {configuration.name}
          <IdeIcon name="closeSmall" />
        </span>
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction icon="hide" label="Hide" onClick={onHide} />
      </div>
      <div className={styles.body}>
        <div className={styles.actions}>
          <ToolWindowAction
            icon="rerun"
            label="Rerun"
            onClick={runProcess.start}
          />
          <ToolWindowAction
            icon="stop"
            label="Stop"
            isDisabled={!isRunning}
            onClick={runProcess.stop}
          />
        </div>
        {/* [React] onScroll: 스크롤이 움직일 때마다 부른다. tabIndex={0}: 키보드로도 스크롤할 수 있게 포커스를 받는다 */}
        <div
          ref={consoleRef}
          className={styles.console}
          style={{
            fontSize,
            lineHeight: `${Math.round(fontSize * LINE_HEIGHT_RATIO)}px`,
          }}
          tabIndex={0}
          role="region"
          aria-label="Run console"
          onScroll={rememberScroll}
        >
          {/* [React] 조건 ? A : B: 실행한 적이 있으면 로그를, 없으면 안내를 그린다 */}
          {hasRun ? (
            // 줄은 뒤에만 붙고 순서가 바뀌지 않아서 key로 순서 번호를 쓴다
            lines.map((line, lineIndex) => (
              <div key={lineIndex} className={styles.line}>
                {line.map(({ text, style }, index) => (
                  <span key={index} className={style && styles[style]}>
                    {text}
                  </span>
                ))}
              </div>
            ))
          ) : (
            <p className={styles.guide}>
              위쪽의 초록 실행 버튼을 누르면 여기에 로그가 나옵니다.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
