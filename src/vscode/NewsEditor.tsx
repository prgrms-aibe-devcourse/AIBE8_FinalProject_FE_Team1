import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import Editor, { loader, type OnMount } from '@monaco-editor/react'
import { shikiToMonaco } from '@shikijs/monaco'
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import CssWorker from 'monaco-editor/languages/features/css/css.worker?worker'
import HtmlWorker from 'monaco-editor/languages/features/html/html.worker?worker'
import JsonWorker from 'monaco-editor/languages/features/json/json.worker?worker'
import TypeScriptWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker'
import { createHighlighter, type ThemeRegistration } from 'shiki'
import { bundledLanguages } from 'shiki/langs'
import {
  EXTRA_COLOR_THEMES,
  ISLANDS_DARK_THEME,
  toEditorThemeName,
  type EditorColorTheme,
} from './colorThemes'
import { bundledThemes } from 'shiki/themes'
import styles from './NewsEditor.module.css'

export type CursorPosition = {
  lineNumber: number
  column: number
}

// Command Palette에서 고른 검색 결과. requestId가 바뀔 때마다 그 줄로 이동한다
export type SearchReveal = {
  requestId: number
  path: string
  lineNumber: number
  column: number
  keyword: string
}

// 줄 번호 옆(glyph margin)에 찍는 점(브레이크포인트). 키워드 파일에서 구독 표시로 쓴다 (#177).
// 에디터는 어느 줄에 점을 찍고, 어느 줄을 누를 수 있는지만 안다. 무엇을 구독하는지는 모른다
export type EditorBreakpoints = {
  // 점을 찍을 줄 번호 (1부터)
  lines: number[]
  // 누를 수 있는 줄 번호. 이 줄에서만 마우스를 올리면 흐린 점이 보이고, 누르면 onToggle을 부른다
  targetLines: number[]
  // 누를 수 있는 줄의 점 자리를 눌렀을 때
  onToggle: (lineNumber: number) => void
}

// 빨간 밑줄을 긋고 줄 끝에 이유를 보여 줄 줄 (#349)
export type EditorLineError = {
  lineNumber: number
  message: string
}

// 사용자가 고치고 있는 글의 맨 아래에 한 번 덧붙일 글 (#349)
export type EditorAppend = {
  // 지금 글을 받아 덧붙일 글을 돌려준다. 덧붙일 것이 없으면 빈 글
  toText: (currentText: string) => string
  // 덧붙인 뒤의 글 전체를 알린다. 덧붙일 것이 없었을 때도 부른다
  onAppended: (text: string) => void
}

// 마우스를 올리거나 누를 수 있는 글자 자리 (구독한 키워드 블록 파일의 배열 변수 이름, "더 보기" 줄).
// 에디터는 어느 자리에 마우스가 들어오고 나갔는지, 어디를 눌렀는지만 알린다. 그 뒤에 무엇을 띄우는지는 모른다
export type EditorHotspot = {
  id: string
  // 줄 번호와 그 줄의 글자 범위 [startColumn, endColumn). 모두 1부터 센다
  lineNumber: number
  startColumn: number
  endColumn: number
}

export type EditorHotspots = {
  spots: EditorHotspot[]
  // 마우스가 자리에 들어왔을 때. 그 자리 글자의 왼쪽 아래 화면 좌표를 같이 넘긴다.
  // VSCode hover처럼 단어 바로 아래에 창을 띄울 수 있게 한다
  onEnter: (id: string, anchor: HotspotAnchor) => void
  // 마우스가 자리에서 나갔을 때 (다른 자리로 옮겨 가도 먼저 부른다)
  onLeave: () => void
  // 자리를 눌렀을 때
  onClick: (id: string, anchor: HotspotAnchor) => void
}

// 자리 글자의 화면 좌표 (브라우저 창 기준 px). left는 글자 시작, top·bottom은 그 줄의 위·아래
export type HotspotAnchor = {
  left: number
  top: number
  bottom: number
}

// 줄 번호 칸과 그 오른쪽 여백의 너비
export type EditorGutterSize = {
  // 줄 번호 칸을 최소 몇 자리 너비로 둘지
  lineNumberDigits: number
  // 줄 번호와 코드 사이 여백(px). 접기 화살표 자리 16px은 Monaco가 여기에 더한다
  gapWidth: number
}

// 줄 번호와 코드 사이에 그릴 그림. 모양은 넘기는 쪽의 CSS 클래스가 정한다
export type EditorGutterIcon = {
  lineNumber: number
  className: string
}

type NewsEditorProps = {
  path: string
  languageId: string
  content: string
  isReadOnly: boolean
  // 설정 탭의 Font Size·Color Theme
  fontSize: number
  colorTheme: EditorColorTheme
  searchReveal: SearchReveal | undefined
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
  // 스크롤이 맨 아래에 닿았을 때 (뉴스 파일은 여기서 다음 20개를 불러온다).
  // 내용이 짧아 스크롤할 것이 없을 때도 부른다
  onScrollToEnd?: () => void
  // 긴 줄을 에디터 폭에 맞춰 접어서 보여 준다 (파일 내용은 한 줄 그대로라 검색은 그대로 된다)
  wordWrap?: boolean
  // 브레이크포인트. 키워드 파일에서만 넘긴다. 없으면 줄 번호 옆을 눌러도 아무 일도 없다
  breakpoints?: EditorBreakpoints
  lineErrors?: EditorLineError[]
  // 덧붙일 글이 없으면 undefined
  pendingAppend?: EditorAppend
  // 마우스를 올리거나 누를 수 있는 글자 자리. 구독한 키워드 블록 파일(keywordBlocksFile.ts)에서만 넘긴다.
  // 넘기면 Monaco 기본 hover(타입 설명 창)는 끈다. 두 창이 겹쳐 뜨지 않게 하려고
  hotspots?: EditorHotspots
  // 에디터 글꼴. 안 넘기면 VSCode와 같은 기본 글꼴을 쓴다
  fontFamily?: string
  // 오른쪽 미니맵을 보여 줄지. 안 넘기면 보여 준다
  hasMinimap?: boolean
  // 한 줄의 높이(px). 안 넘기면 VSCode처럼 글자 크기의 1.5배
  lineHeight?: number
  // 안 넘기면 Monaco 기본 너비
  gutterSize?: EditorGutterSize
  // 안 넘기면 아무것도 그리지 않는다
  gutterIcons?: EditorGutterIcon[]
  // 메뉴가 쓸 손잡이를 넣을 곳. 에디터가 준비되기 전에는 undefined
  handleRef?: Ref<EditorHandle | undefined>
}

// 마지막 줄에서 이 줄 수 안쪽이 화면에 보이면 "끝에 닿았다"고 본다. 딱 끝에 닿기 전에 미리 불러오기 위해서다
const SCROLL_END_THRESHOLD_LINES = 10

// 줄 오류 마커의 주인 이름. Monaco는 이 이름으로 우리가 그은 밑줄만 골라 지운다
const LINE_ERROR_OWNER = 'line-error'

const FONT_FAMILY = 'Menlo, Monaco, "Courier New", monospace'
const HIGHLIGHT_LANGUAGES = [
  'javascript',
  'typescript',
  'json',
  'markdown',
  'css',
  'html',
  'java',
  'python',
  'sql',
  'yaml',
  // 폴더 구조 테마(#70): Vue 파일, Spring의 build.gradle
  'vue',
  'groovy',
]

// .tsx·.jsx 파일의 언어 이름은 VSCode와 같은 typescriptreact·javascriptreact다 (fileTypes.ts, #175).
// Shiki는 이 문법을 'tsx'·'jsx' 이름으로만 알아서, 문법을 불러올 때 VSCode 이름을 별명(aliases)으로 붙인다
const VSCODE_NAMED_LANGUAGES = [
  { shikiId: 'tsx', vscodeId: 'typescriptreact' },
  { shikiId: 'jsx', vscodeId: 'javascriptreact' },
] as const

// Monaco에는 typescriptreact·javascriptreact·vue·groovy 언어가 따로 없어서 등록해야 Shiki가 그 문법으로 색을 칠한다.
// 괄호 색 구분·자동 닫기가 되도록 괄호 규칙도 같이 넣는다
const EXTRA_MONACO_LANGUAGES = [
  ...VSCODE_NAMED_LANGUAGES.map(({ vscodeId }) => vscodeId),
  'vue',
  'groovy',
]
const JSX_LANGUAGE_CONFIGURATION: monaco.languages.LanguageConfiguration = {
  comments: { lineComment: '//', blockComment: ['/*', '*/'] },
  brackets: [
    ['{', '}'],
    ['[', ']'],
    ['(', ')'],
  ],
  autoClosingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" },
    { open: '`', close: '`' },
  ],
}

// CDN 대신 설치한 monaco-editor 패키지를 쓴다 (회사망·오프라인에서도 뜨게).
// 언어마다 자동 완성·검사를 맡는 작업자(worker)가 따로 있다
self.MonacoEnvironment = {
  getWorker(_workerId, label) {
    if (label === 'typescript' || label === 'javascript') {
      return new TypeScriptWorker()
    }
    if (label === 'json') {
      return new JsonWorker()
    }
    if (label === 'css') {
      return new CssWorker()
    }
    if (label === 'html') {
      return new HtmlWorker()
    }
    return new EditorWorker()
  },
}
loader.config({ monaco })

// 기사 파일은 코드처럼 보이기만 하면 되므로 타입 오류 밑줄을 끈다
monaco.typescript.typescriptDefaults.setDiagnosticsOptions({
  noSemanticValidation: true,
  noSyntaxValidation: true,
})
monaco.typescript.javascriptDefaults.setDiagnosticsOptions({
  noSemanticValidation: true,
  noSyntaxValidation: true,
})

const editorReady = setupEditor()

// Monaco 기본 색칠 규칙은 VSCode와 달라서, VSCode와 같은 TextMate 문법·테마를 쓰는 Shiki로 색을 칠한다
async function setupEditor() {
  const [themes, vscodeNamedLanguages] = await Promise.all([
    createThemes(),
    loadVscodeNamedLanguages(),
  ])
  const highlighter = await createHighlighter({
    themes,
    langs: [...HIGHLIGHT_LANGUAGES, ...vscodeNamedLanguages],
  })
  EXTRA_MONACO_LANGUAGES.forEach((id) => {
    monaco.languages.register({ id })
    monaco.languages.setLanguageConfiguration(id, JSX_LANGUAGE_CONFIGURATION)
  })
  shikiToMonaco(highlighter, monaco)
}

// Shiki의 tsx·jsx 문법을 불러와 VSCode 이름을 별명으로 붙인다.
// shikiToMonaco는 Shiki가 아는 이름(별명 포함)과 Monaco에 등록한 이름이 같은 언어만 색칠하므로 둘을 맞춘다
async function loadVscodeNamedLanguages() {
  const languages = await Promise.all(
    VSCODE_NAMED_LANGUAGES.map(async ({ shikiId, vscodeId }) => {
      const { default: grammars } = await bundledLanguages[shikiId]()
      // 문법 묶음에는 tsx 안에서 쓰는 다른 문법이 같이 들어 있을 수 있어서, 이름이 같은 본 문법에만 별명을 붙인다
      return grammars.map((grammar) =>
        grammar.name === shikiId
          ? { ...grammar, aliases: [...(grammar.aliases ?? []), vscodeId] }
          : grammar,
      )
    }),
  )
  return languages.flat()
}

// VSCode 기본 테마는 코드 색을 Dark+ / Light+에서 가져오고 화면 색만 다르다.
// 그래서 Dark+ / Light+에 각 테마의 에디터 색을 덮어써서 기본 테마 3개를 만든다 (#68)
async function createThemes(): Promise<ThemeRegistration[]> {
  const darkPlus = (await bundledThemes['dark-plus']()).default
  const lightPlus = (await bundledThemes['light-plus']()).default

  // 추가 색 테마(#69)는 테마 파일 그대로 쓰고 이름만 바꾼다
  const extraThemes = await Promise.all(
    EXTRA_COLOR_THEMES.map(async (colorTheme) => ({
      ...(await bundledThemes[colorTheme]()).default,
      name: toEditorThemeName(colorTheme),
    })),
  )

  return [
    ...extraThemes,
    ISLANDS_DARK_THEME,
    {
      ...darkPlus,
      name: toEditorThemeName('dark-modern'),
      colors: {
        ...darkPlus.colors,
        'editor.background': '#1F1F1F',
        'editor.foreground': '#CCCCCC',
        'editorLineNumber.foreground': '#6E7681',
        'editorLineNumber.activeForeground': '#CCCCCC',
        'editorIndentGuide.background1': '#404040',
        'editorIndentGuide.activeBackground1': '#707070',
        'editorBracketHighlight.foreground1': '#FFD700',
        'editorBracketHighlight.foreground2': '#DA70D6',
        'editorBracketHighlight.foreground3': '#179FFF',
      },
    },
    {
      ...lightPlus,
      name: toEditorThemeName('light-modern'),
      colors: {
        ...lightPlus.colors,
        'editor.background': '#FFFFFF',
        'editor.foreground': '#3B3B3B',
        'editorLineNumber.foreground': '#6E7681',
        'editorLineNumber.activeForeground': '#171184',
        'editorIndentGuide.background1': '#D3D3D3',
        'editorIndentGuide.activeBackground1': '#939393',
        'editorBracketHighlight.foreground1': '#0431FA',
        'editorBracketHighlight.foreground2': '#319331',
        'editorBracketHighlight.foreground3': '#7B3814',
      },
    },
    {
      ...darkPlus,
      name: toEditorThemeName('dark-high-contrast'),
      colors: {
        ...darkPlus.colors,
        'editor.background': '#000000',
        'editor.foreground': '#FFFFFF',
        'editorLineNumber.foreground': '#FFFFFF',
        'editorLineNumber.activeForeground': '#F38518',
        'editorIndentGuide.background1': '#7C7C7C',
        'editorIndentGuide.activeBackground1': '#FFFFFF',
        'editorBracketHighlight.foreground1': '#FFD700',
        'editorBracketHighlight.foreground2': '#DA70D6',
        'editorBracketHighlight.foreground3': '#87CEFA',
      },
    },
  ]
}

function useEditorReady() {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    editorReady.then(() => setIsReady(true))
  }, [])

  return isReady
}

const EDITOR_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  // VSCode 기본값: 괄호를 짝마다 다른 색으로, 들여쓰기 안내선 표시
  bracketPairColorization: { enabled: true },
  guides: { indentation: true, highlightActiveIndentation: true },
  // 크롬에서는 기본으로 새 입력 방식(EditContext)을 쓰는데, 이 방식은 아래 domReadOnly를 따르지 않는다.
  // 예전 입력 방식(textarea)으로 두어야 읽기 전용 파일에서 한글 조합이 막힌다 (#109)
  editContext: false,
  // 뉴스 제목의 ‘ ’ 같은 글자에 노란 네모를 치지 않는다. 영어 코드에 섞인 비슷한 글자를 찾는 기능이라 한글 기사에는 맞지 않다
  unicodeHighlight: {
    ambiguousCharacters: false,
    invisibleCharacters: false,
    nonBasicASCII: false,
  },
}

// 메뉴(Edit·Selection·Go)가 에디터에 일을 시키는 손잡이
export type EditorHandle = {
  // Monaco 명령을 이름으로 실행한다. 예) 'undo', 'actions.find'
  runCommand: (commandId: string) => void
  save: () => void
}

// Monaco Editor는 이 컴포넌트와 editorModels.ts에서만 쓴다 (CLEAN_CODE.md 6. 외부 코드와의 경계)
export function NewsEditor({
  path,
  languageId,
  content,
  isReadOnly,
  fontSize,
  colorTheme,
  searchReveal,
  onCursorChange,
  onContentChange,
  onSave,
  onScrollToEnd,
  wordWrap = false,
  breakpoints,
  lineErrors,
  pendingAppend,
  hotspots,
  fontFamily = FONT_FAMILY,
  hasMinimap = true,
  lineHeight = Math.round(fontSize * 1.5),
  gutterSize,
  gutterIcons,
  handleRef,
}: NewsEditorProps) {
  const isEditorReady = useEditorReady()
  // Monaco 이벤트는 처음 띄울 때 한 번만 등록하므로, 탭을 바꿔도 지금 경로와 콜백을 쓰도록 ref에 둔다
  const latestRef = useRef({
    path,
    isReadOnly,
    onContentChange,
    onSave,
    onScrollToEnd,
    breakpoints,
    pendingAppend,
    hotspots,
  })
  useEffect(() => {
    latestRef.current = {
      path,
      isReadOnly,
      onContentChange,
      onSave,
      onScrollToEnd,
      breakpoints,
      pendingAppend,
      hotspots,
    }
  })
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor>()
  const lineHighlightRef =
    useRef<monaco.editor.IEditorDecorationsCollection>(undefined)
  // 다른 탭을 보고 돌아왔을 때 같은 검색 결과로 다시 이동하지 않게 한다
  const handledRequestIdRef = useRef<number>(undefined)
  // [React] useImperativeHandle: 부모가 handleRef로 에디터에 직접 일을 시킬 수 있게 손잡이를 넣어 준다.
  // 에디터가 화면에서 사라지면 React가 handleRef를 비운다
  useImperativeHandle(
    handleRef,
    () =>
      editor && {
        runCommand: (commandId) => {
          // 메뉴를 누르느라 빠져나간 포커스를 되돌려야 명령이 에디터에 먹는다
          editor.focus()
          editor.trigger('menu', commandId, null)
        },
        save: () => {
          const latest = latestRef.current
          latest.onSave(latest.path, editor.getValue())
        },
      },
    [editor],
  )
  // [React] useState: 마우스가 올라가 있는 점 자리의 줄 번호. 이 줄에 흐린 점을 찍는다 (누를 수 있는 줄일 때만)
  const [hoveredLineNumber, setHoveredLineNumber] = useState<number>()
  // 지금 에디터에 찍혀 있는 점들. 다시 찍기 전에 지운다
  const breakpointDecorationsRef =
    useRef<monaco.editor.IEditorDecorationsCollection>(undefined)

  // [React] useRef: 지금 한글을 조합하는 중인지. 화면에 보일 값이 아니라 ref에 둔다
  const isComposingRef = useRef(false)
  const hasPendingAppend = pendingAppend !== undefined
  // [React] useEffect: 덧붙일 글이 생기거나 그 파일을 열면 실행된다.
  // 한글을 조합하는 중에 글을 넣으면 쓰던 글자가 깨지므로 조합이 끝난 뒤에 넣는다
  useEffect(() => {
    if (editor === undefined || !hasPendingAppend) {
      return
    }
    const append = () => {
      const pending = latestRef.current.pendingAppend
      if (pending) {
        appendToEnd(editor, pending)
      }
    }
    if (!isComposingRef.current) {
      append()
      return
    }
    const listener = editor.onDidCompositionEnd(append)
    return () => listener.dispose()
  }, [editor, path, hasPendingAppend])

  // 점 찍힌 줄(빨간 원)과 마우스를 올린 줄(흐린 원)을 그린다. 브레이크포인트가 없는 파일이면 아무것도 안 찍는다.
  // [React] useEffect: 점 찍힌 줄이나 마우스 위치가 바뀔 때마다 다시 그린다.
  // return 함수가 지금 점을 지워서, 다른 파일로 바꿔도 앞 파일의 점이 남지 않는다
  // 점 찍힌 줄을 글자로 바꿔 둔다. 부모가 그릴 때마다 새 배열을 넘겨도, 줄이 그대로면 effect가 다시 돌지 않는다
  const breakpointLinesKey = breakpoints?.lines.join(',')
  useEffect(() => {
    if (editor === undefined || breakpointLinesKey === undefined) {
      return
    }
    const breakpointLines =
      breakpointLinesKey === '' ? [] : breakpointLinesKey.split(',').map(Number)
    const hintLines =
      hoveredLineNumber === undefined ||
      breakpointLines.includes(hoveredLineNumber)
        ? []
        : [hoveredLineNumber]
    breakpointDecorationsRef.current = editor.createDecorationsCollection([
      ...breakpointLines.map((lineNumber) =>
        toGlyphDecoration(lineNumber, styles.breakpoint),
      ),
      ...hintLines.map((lineNumber) =>
        toGlyphDecoration(lineNumber, styles.breakpointHint),
      ),
    ])
    return () => breakpointDecorationsRef.current?.clear()
    // content: 글을 고치면 Monaco가 점을 다른 줄로 옮길 수 있어, 줄 번호가 그대로여도 다시 찍는다
  }, [editor, path, content, breakpointLinesKey, hoveredLineNumber])

  // [React] useEffect: 잘못된 줄이나 글이 바뀔 때마다 밑줄과 이유를 다시 그린다. return 함수가 앞에 그린 것을 지운다.
  // 부모가 그릴 때마다 새 배열을 넘겨도 내용이 같으면 effect가 다시 돌지 않게 글자로 바꿔 둔다
  const lineErrorsKey = JSON.stringify(lineErrors ?? [])
  useEffect(() => {
    const model = editor?.getModel()
    const errors = JSON.parse(lineErrorsKey) as EditorLineError[]
    if (!editor || !model || errors.length === 0) {
      return
    }
    // 마커(marker): Monaco가 밑줄을 긋고, 마우스를 올리면 이유를 띄운다
    monaco.editor.setModelMarkers(
      model,
      LINE_ERROR_OWNER,
      errors.map(({ lineNumber, message }) => ({
        severity: monaco.MarkerSeverity.Error,
        message,
        startLineNumber: lineNumber,
        startColumn: model.getLineFirstNonWhitespaceColumn(lineNumber),
        endLineNumber: lineNumber,
        endColumn: model.getLineLastNonWhitespaceColumn(lineNumber),
      })),
    )
    // 줄 끝에 붙는 이유. 화면에만 보이고 파일 글에는 들어가지 않는다
    const messages = editor.createDecorationsCollection(
      errors.map(({ lineNumber, message }) => {
        const endColumn = model.getLineMaxColumn(lineNumber)
        return {
          range: new monaco.Range(lineNumber, endColumn, lineNumber, endColumn),
          options: {
            showIfCollapsed: true,
            after: {
              content: `    ${message}`,
              inlineClassName: styles.lineError,
              cursorStops: monaco.editor.InjectedTextCursorStops.None,
            },
          },
        }
      }),
    )
    return () => {
      messages.clear()
      // 로그아웃으로 이미 지워진 모델에는 마커를 고칠 수 없다
      if (!model.isDisposed()) {
        monaco.editor.setModelMarkers(model, LINE_ERROR_OWNER, [])
      }
    }
  }, [editor, path, content, lineErrorsKey])

  // 줄 번호와 코드 사이의 그림을 그린다.
  // 부모가 그릴 때마다 새 배열을 넘겨도 내용이 같으면 effect가 다시 돌지 않게 글자로 바꿔 둔다
  const gutterIconsKey = JSON.stringify(gutterIcons ?? [])
  // [React] useEffect: 파일이나 그림 목록이 바뀔 때마다 다시 그린다. return 함수가 앞에 그린 것을 지운다
  useEffect(() => {
    const icons = JSON.parse(gutterIconsKey) as EditorGutterIcon[]
    if (editor === undefined || icons.length === 0) {
      return
    }
    const decorations = editor.createDecorationsCollection(
      icons.map(({ lineNumber, className }) => ({
        range: new monaco.Range(lineNumber, 1, lineNumber, 1),
        options: { linesDecorationsClassName: className },
      })),
    )
    return () => decorations.clear()
  }, [editor, path, gutterIconsKey])

  // 검색한 줄로 이동해 줄 전체를 강조하고, 찾기 창(⌘F)에 키워드를 넣어 다음 일치로 이동할 수 있게 한다
  useEffect(() => {
    if (
      editor === undefined ||
      searchReveal?.path !== path ||
      searchReveal.requestId === handledRequestIdRef.current
    ) {
      return
    }
    handledRequestIdRef.current = searchReveal.requestId
    const { lineNumber, column, keyword } = searchReveal
    const keywordRange = new monaco.Range(
      lineNumber,
      column,
      lineNumber,
      column + keyword.length,
    )

    lineHighlightRef.current?.clear()
    lineHighlightRef.current = editor.createDecorationsCollection([
      {
        range: keywordRange,
        options: { isWholeLine: true, className: styles.searchLine },
      },
    ])
    editor.revealLineInCenter(lineNumber)
    editor.setSelection(keywordRange)
    editor.focus()
    editor.trigger('command-palette', 'actions.findWithSelection', null)
  }, [editor, path, searchReveal])

  // 읽기 전용 파일(뉴스)은 내용이 바뀌면(다음 20개를 불러오면) 에디터 글도 바꾼다.
  // 앞부분은 그대로 두고 달라진 뒷부분만 바꿔야 보고 있던 스크롤 위치가 움직이지 않는다
  useEffect(() => {
    const model = editor?.getModel()
    if (model && isReadOnly && model.getValue() !== content) {
      replaceChangedTail(model, content)
    }
  }, [editor, path, content, isReadOnly])

  // 마우스를 올릴 수 있는 자리에 밑줄 모양을 입힌다. 자리 목록을 글자로 바꿔, 자리가 그대로면 다시 그리지 않는다
  const hotspotsKey = hotspots?.spots
    .map((spot) => `${spot.lineNumber}:${spot.startColumn}-${spot.endColumn}`)
    .join(',')
  // 지금 마우스가 올라가 있는 자리의 id. 화면에 보일 값이 아니라 ref에 둔다
  const hoveredSpotIdRef = useRef<string>(undefined)
  const hotspotDecorationsRef =
    useRef<monaco.editor.IEditorDecorationsCollection>(undefined)
  // [React] useEffect: 자리 목록이나 파일 내용이 바뀌면 밑줄을 다시 그린다.
  // 내용을 바꾸는 위 useEffect보다 뒤에 둔다. 먼저 그리면 내용이 바뀔 때 Monaco가 밑줄을 다른 자리로 옮긴다
  useEffect(() => {
    hoveredSpotIdRef.current = undefined
    if (editor === undefined || hotspotsKey === undefined) {
      return
    }
    hotspotDecorationsRef.current = editor.createDecorationsCollection(
      (latestRef.current.hotspots?.spots ?? []).map((spot) => ({
        range: new monaco.Range(
          spot.lineNumber,
          spot.startColumn,
          spot.lineNumber,
          spot.endColumn,
        ),
        options: { inlineClassName: styles.hotspot },
      })),
    )
    return () => hotspotDecorationsRef.current?.clear()
  }, [editor, path, content, hotspotsKey])

  // 이름을 바꿔 확장자가 달라지면 문법 색도 새 언어로 바꾼다
  useEffect(() => {
    const model = editor?.getModel()
    if (model && model.getLanguageId() !== languageId) {
      monaco.editor.setModelLanguage(model, languageId)
    }
  }, [editor, path, languageId])

  const handleMount: OnMount = (mountedEditor) => {
    setEditor(mountedEditor)
    mountedEditor.onDidChangeModelContent(() => {
      const latest = latestRef.current
      // 읽기 전용 파일은 사용자가 고친 것이 아니라 기사를 더 불러온 것이라 "저장 안 됨"으로 보지 않는다
      if (latest.isReadOnly) {
        return
      }
      latest.onContentChange(latest.path, mountedEditor.getValue())
    })
    // 스크롤하거나 내용 길이가 바뀔 때마다 맨 아래에 닿았는지 본다.
    // 픽셀로 재지 않고 "화면에 보이는 마지막 줄"로 잰다. VSCode처럼 마지막 줄 아래에
    // 빈 공간이 더 있어서(scrollBeyondLastLine) 픽셀로는 끝까지 내려도 거리가 0이 되지 않는다
    const checkScrollEnd = () => {
      const lineCount = mountedEditor.getModel()?.getLineCount() ?? 0
      const lastVisibleLine =
        mountedEditor.getVisibleRanges().at(-1)?.endLineNumber ?? 0
      if (lastVisibleLine >= lineCount - SCROLL_END_THRESHOLD_LINES) {
        latestRef.current.onScrollToEnd?.()
      }
    }
    mountedEditor.onDidScrollChange(checkScrollEnd)
    mountedEditor.onDidContentSizeChange(checkScrollEnd)
    mountedEditor.onDidCompositionStart(() => {
      isComposingRef.current = true
    })
    mountedEditor.onDidCompositionEnd(() => {
      isComposingRef.current = false
    })
    // ⌘S(윈도우는 Ctrl+S)로 저장
    mountedEditor.addCommand(
      monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS,
      () => {
        const latest = latestRef.current
        latest.onSave(latest.path, mountedEditor.getValue())
      },
    )
    // 줄 번호 옆 점 자리(glyph margin)를 누르면 그 줄의 브레이크포인트를 켜고 끈다.
    // VSCode처럼 점 자리만 받고, 줄 번호를 누르면 원래대로 그 줄이 선택된다
    mountedEditor.onMouseDown((event) => {
      const lineNumber = toTargetGlyphLine(event, latestRef.current.breakpoints)
      if (lineNumber !== undefined) {
        latestRef.current.breakpoints?.onToggle(lineNumber)
      }
      // 마우스를 올릴 수 있는 자리를 누르면 onClick (기다리지 않고 바로 창을 띄운다)
      const spot = toTargetHotspot(event, latestRef.current.hotspots)
      const anchor = spot && toHotspotAnchor(mountedEditor, spot)
      if (spot !== undefined && anchor !== undefined) {
        latestRef.current.hotspots?.onClick(spot.id, anchor)
      }
    })
    mountedEditor.onMouseMove((event) => {
      setHoveredLineNumber(
        toTargetGlyphLine(event, latestRef.current.breakpoints),
      )
      // 다른 자리로 옮겨 가면 앞 자리에서 나간 것(onLeave)을 먼저 알리고, 새 자리에 들어온 것(onEnter)을 알린다
      const hotspots = latestRef.current.hotspots
      const spot = toTargetHotspot(event, hotspots)
      if (spot?.id === hoveredSpotIdRef.current) {
        return
      }
      if (hoveredSpotIdRef.current !== undefined) {
        hotspots?.onLeave()
      }
      hoveredSpotIdRef.current = spot?.id
      const anchor = spot && toHotspotAnchor(mountedEditor, spot)
      if (spot !== undefined && anchor !== undefined) {
        hotspots?.onEnter(spot.id, anchor)
      }
    })
    mountedEditor.onMouseLeave(() => {
      setHoveredLineNumber(undefined)
      if (hoveredSpotIdRef.current !== undefined) {
        hoveredSpotIdRef.current = undefined
        latestRef.current.hotspots?.onLeave()
      }
    })
    mountedEditor.onDidChangeCursorPosition((event) => {
      onCursorChange({
        lineNumber: event.position.lineNumber,
        column: event.position.column,
      })
    })
  }

  if (!isEditorReady) {
    return null
  }

  return (
    <Editor
      theme={toEditorThemeName(colorTheme)}
      path={path}
      defaultLanguage={languageId}
      defaultValue={content}
      // domReadOnly: 읽기 전용 파일은 입력칸 자체를 브라우저 읽기 전용으로 만든다.
      // 한글 입력 상태에서 Z를 누르면 'ㅋ' 조합이 시작돼 "Cannot edit in read-only editor" 알림이 뜨는데,
      // 한글 조합은 keydown을 막아도 멈추지 않아서 입력칸에서 조합이 시작되지 않게 한다 (#109)
      options={{
        ...EDITOR_OPTIONS,
        readOnly: isReadOnly,
        domReadOnly: isReadOnly,
        fontFamily,
        minimap: { enabled: hasMinimap },
        fontSize,
        lineHeight,
        // [React] 조건 && 객체를 펼치면(...) 조건이 거짓일 때는 아무 설정도 더하지 않는다
        ...(gutterSize && {
          lineNumbersMinChars: gutterSize.lineNumberDigits,
          lineDecorationsWidth: gutterSize.gapWidth,
        }),
        wordWrap: wordWrap ? 'on' : 'off',
        // 줄 번호 왼쪽 점 자리. 브레이크포인트를 쓰는 파일(키워드 파일)에서만 연다. 다른 파일은 지금처럼 없다
        glyphMargin: breakpoints !== undefined,
        // 마우스를 올리면 창을 띄우는 파일에서는 Monaco 기본 hover(타입 설명 창)를 끈다
        hover: { enabled: hotspots === undefined ? 'on' : 'off' },
      }}
      // 탭을 모두 닫아 에디터가 사라져도 파일 내용(모델)을 지우지 않는다
      keepCurrentModel
      onMount={handleMount}
    />
  )
}

// 마우스가 누를 수 있는 줄의 점 자리 위에 있으면 그 줄 번호, 아니면 undefined
function toTargetGlyphLine(
  event: monaco.editor.IEditorMouseEvent,
  breakpoints: EditorBreakpoints | undefined,
): number | undefined {
  const lineNumber = event.target.position?.lineNumber
  if (
    breakpoints === undefined ||
    lineNumber === undefined ||
    event.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
    !breakpoints.targetLines.includes(lineNumber)
  ) {
    return undefined
  }
  return lineNumber
}

// 자리 글자의 왼쪽 아래 화면 좌표. 그 줄이 화면에 안 보이면 undefined
function toHotspotAnchor(
  editor: monaco.editor.IStandaloneCodeEditor,
  spot: EditorHotspot,
): HotspotAnchor | undefined {
  const position = editor.getScrolledVisiblePosition({
    lineNumber: spot.lineNumber,
    column: spot.startColumn,
  })
  const editorRect = editor.getDomNode()?.getBoundingClientRect()
  if (position === null || editorRect === undefined) {
    return undefined
  }
  const top = editorRect.top + position.top
  return {
    left: editorRect.left + position.left,
    top,
    bottom: top + position.height,
  }
}

// 마우스가 글자 자리 위에 있으면 그 자리, 아니면 undefined
function toTargetHotspot(
  event: monaco.editor.IEditorMouseEvent,
  hotspots: EditorHotspots | undefined,
): EditorHotspot | undefined {
  const position = event.target.position
  if (
    hotspots === undefined ||
    position === null ||
    event.target.type !== monaco.editor.MouseTargetType.CONTENT_TEXT
  ) {
    return undefined
  }
  return hotspots.spots.find(
    (spot) =>
      spot.lineNumber === position.lineNumber &&
      position.column >= spot.startColumn &&
      position.column < spot.endColumn,
  )
}

// 줄 번호 옆 점 자리에 className 모양(빨간 원, 흐린 원)을 찍는 장식
function toGlyphDecoration(
  lineNumber: number,
  className: string,
): monaco.editor.IModelDeltaDecoration {
  return {
    range: new monaco.Range(lineNumber, 1, lineNumber, 1),
    options: { glyphMarginClassName: className },
  }
}

// 글 맨 아래에만 덧붙인다. 커서, 선택한 글자, 실행 취소 기록은 그대로 둔다.
// setValue는 이 셋을 모두 지우고, 실행 취소 기록에 남는 편집(executeEdits)은 ⌘Z로 덧붙인 단어가 사라져서 applyEdits를 쓴다
function appendToEnd(
  editor: monaco.editor.IStandaloneCodeEditor,
  { toText, onAppended }: EditorAppend,
) {
  const model = editor.getModel()
  if (model === null) {
    return
  }
  const text = toText(model.getValue())
  if (text !== '') {
    const end = model.getFullModelRange().getEndPosition()
    const selections = editor.getSelections()
    model.applyEdits([{ range: monaco.Range.fromPositions(end), text }])
    // 커서가 맨 끝에 있으면 덧붙인 글을 따라 내려가므로 원래 자리로 돌린다
    if (selections) {
      editor.setSelections(selections)
    }
  }
  onAppended(model.getValue())
}

// 지금 글과 새 글이 처음으로 달라지는 곳부터 끝까지만 바꾼다
function replaceChangedTail(model: monaco.editor.ITextModel, newText: string) {
  const oldText = model.getValue()
  let sameLength = 0
  while (
    sameLength < oldText.length &&
    sameLength < newText.length &&
    oldText[sameLength] === newText[sameLength]
  ) {
    sameLength += 1
  }
  const start = model.getPositionAt(sameLength)
  const end = model.getPositionAt(oldText.length)
  model.applyEdits([
    {
      range: new monaco.Range(
        start.lineNumber,
        start.column,
        end.lineNumber,
        end.column,
      ),
      text: newText.slice(sameLength),
    },
  ])
}
