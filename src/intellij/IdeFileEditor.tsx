import type { MouseEvent } from 'react'
import { FilePopovers } from '../vscode/FilePopovers'
import { JobPostingView } from '../vscode/JobPostingView'
import { NewsEditor, type EditorGutterIcon } from '../vscode/NewsEditor'
import { useFileEditor } from '../vscode/useFileEditor'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { IdeIcon } from './IdeIcon'
import { toFileKind } from './projectTree'
import { EDITOR_FONT_FAMILY } from './useEditorFont'
import styles from './IdeFileEditor.module.css'

// 줄 높이 ÷ 글자 크기. IntelliJ는 글꼴 자체의 높이(16px에서 22px)에 줄 간격 1.2를 곱하고 올림해 27px이 된다
const LINE_HEIGHT_RATIO = 27 / 16
const LINE_NUMBER_DIGITS = 2
// 줄 번호와 코드 사이 여백. 원본처럼 코드가 에디터 왼쪽 끝에서 69px 떨어져 시작한다
const GUTTER_GAP_WIDTH = 34
// 실행 화살표를 붙일 줄: 클래스 선언과 main 메서드
const RUNNABLE_LINE = /\bclass \w+|\bvoid main\(/

type IdeFileEditorProps = {
  workbench: WorkbenchState
  path: string
}

// 열린 파일 하나를 에디터로 보여 준다. EditorPane이 탭 아래에 그린다.
// 파일에 무엇을 보여 줄지(위장 코드, 뉴스, 구독 점, 기사 창)는 VSCode 화면과 같은 useFileEditor가 정하고,
// 여기서는 IntelliJ 모양(글꼴, 줄 간격, 색, 실행 화살표)만 입힌다
export function IdeFileEditor({ workbench, path }: IdeFileEditorProps) {
  const fileEditor = useFileEditor(workbench, path)
  const { jobCategory, editor, hasBreakpoints } = fileEditor
  const { fontSize } = workbench
  const lineHeight = Math.round(fontSize * LINE_HEIGHT_RATIO)

  // [React] 여기서 return하면 아래 에디터는 그려지지 않는다. 채용공고 파일은 에디터 대신 필터와 표로 보여 준다
  if (jobCategory) {
    return (
      // [React] key: 다른 직무 파일로 가면 화면을 새로 만든다. 앞 직무의 공고가 잠깐 남아 보이지 않는다
      <JobPostingView
        key={jobCategory}
        category={jobCategory}
        filter={workbench.jobFilter}
        onFilterChange={workbench.setJobFilter}
      />
    )
  }

  return (
    <>
      {/* [React] onMouseDownCapture: 안쪽 요소보다 먼저 클릭을 받는다 */}
      <div className={styles.editor} onMouseDownCapture={ignoreRunArrowClick}>
        {/* [React] {...editor}: 객체에 든 값을 props로 한꺼번에 넘긴다 */}
        <NewsEditor
          {...editor}
          fontSize={fontSize}
          lineHeight={lineHeight}
          gutterSize={{
            lineNumberDigits: LINE_NUMBER_DIGITS,
            // 키워드 파일은 줄 번호 왼쪽에 구독 점 자리(줄 높이만큼)가 생기므로, 그만큼 여백을 줄여 코드 위치를 맞춘다
            gapWidth: hasBreakpoints
              ? Math.max(GUTTER_GAP_WIDTH - lineHeight, 0)
              : GUTTER_GAP_WIDTH,
          }}
          gutterIcons={
            toFileKind(path) === 'runnableClass'
              ? toRunArrows(editor.content)
              : undefined
          }
          colorTheme="islands-dark"
          fontFamily={EDITOR_FONT_FAMILY}
          hasMinimap={false}
          handleRef={workbench.editorHandleRef}
        />
      </div>
      <span className={styles.inspection} title="No problems found">
        <IdeIcon name="inspectionsOK" />
      </span>
      <FilePopovers fileEditor={fileEditor} />
    </>
  )
}

// Monaco는 줄 번호와 코드 사이를 누르면 그 줄의 코드를 접는다.
// 실행 화살표를 누른 것은 Monaco에 전하지 않아 아무 일도 일어나지 않게 한다
function ignoreRunArrowClick(event: MouseEvent) {
  if (
    event.target instanceof Element &&
    event.target.classList.contains(styles.runArrow)
  ) {
    event.stopPropagation()
  }
}

// 실행할 수 있는 클래스에서 화살표를 그릴 줄을 찾는다. 모양만 있고 눌러도 실행되지 않는다
function toRunArrows(content: string): EditorGutterIcon[] {
  return content
    .split('\n')
    .flatMap((line, index) =>
      RUNNABLE_LINE.test(line)
        ? [{ lineNumber: index + 1, className: styles.runArrow }]
        : [],
    )
}
