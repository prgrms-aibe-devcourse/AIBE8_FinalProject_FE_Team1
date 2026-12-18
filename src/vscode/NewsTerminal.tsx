import { useEffect, useRef } from 'react'
import { FitAddon } from '@xterm/addon-fit'
import { Terminal, type IDecoration, type IMarker } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import type { TerminalFileSystem } from './fileCommands'
import { getTextWidth, type CommandContext } from './terminalCommand'
import { runTerminalCommand } from './terminalCommandRegistry'
import { getNodeName, ROOT_PATH } from './useExplorerTree'
import { WORKSPACE_NAME } from './workspaceFiles'
import type { TerminalColors } from './colorThemes'
import styles from './NewsTerminal.module.css'

// zsh 프롬프트처럼 지금 폴더 이름만 보여 준다: 'dev@readme readme % ' → cd src/news → 'dev@readme news % '
function toPrompt(currentDirectory: string): string {
  const folderName =
    currentDirectory === ROOT_PATH
      ? WORKSPACE_NAME
      : getNodeName(currentDirectory)
  return `dev@readme ${folderName} % `
}
const WELCOME_MESSAGE = '\x1b[2mType "help" to see commands.\x1b[0m'

// 입력한 명령은 VSCode 터미널처럼 굵게 보인다
const BOLD = '\x1b[1m'
const NORMAL_WEIGHT = '\x1b[22m'

// xterm.js가 보내는 키 입력 값
const ENTER = '\r'
const BACKSPACE = '\u007f'
const CTRL_C = '\u0003'
const ARROW_UP = '\x1b[A'
const ARROW_DOWN = '\x1b[B'
const ARROW_RIGHT = '\x1b[C'
const ARROW_LEFT = '\x1b[D'
// Home/End는 키보드 설정에 따라 두 가지 값으로 온다. Ctrl+A/E는 zsh와 같은 줄 처음·끝
const LINE_START_KEYS = ['\x1b[H', '\x1bOH', '\u0001']
const LINE_END_KEYS = ['\x1b[F', '\x1bOF', '\u0005']
const ESCAPE_PREFIX = '\x1b'

// VSCode 기본 터미널 설정과 같은 값
const TERMINAL_OPTIONS = {
  fontFamily: 'Menlo, Monaco, "Courier New", monospace',
  fontSize: 13,
  lineHeight: 1.4,
  cursorBlink: true,
  // 명령 결과 표시에 쓰는 데코레이션 기능이 아직 실험 단계라 켜야 한다
  allowProposedApi: true,
}

type CommandState = 'incomplete' | 'success' | 'error'

type NewsTerminalProps = {
  newsCategories: NewsCategory[]
  fileSystem: TerminalFileSystem
  terminalColors: TerminalColors | undefined
}

// xterm.js는 이 컴포넌트에서만 쓴다 (CLEAN_CODE.md 6. 외부 코드와의 경계).
// 진짜 쉘 대신 runNewsCommand가 입력한 줄을 해석한다
export function NewsTerminal({
  newsCategories,
  fileSystem,
  terminalColors,
}: NewsTerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<Terminal>(undefined)
  // 터미널은 처음 한 번만 만들기 때문에, 명령을 실행할 때 최신 뉴스·폴더 구조를 ref에서 읽는다
  const newsCategoriesRef = useRef(newsCategories)
  const fileSystemRef = useRef(fileSystem)

  useEffect(() => {
    newsCategoriesRef.current = newsCategories
    fileSystemRef.current = fileSystem
  }, [newsCategories, fileSystem])

  useEffect(() => {
    const container = containerRef.current
    if (container === null) {
      return
    }

    const terminal = new Terminal(TERMINAL_OPTIONS)
    terminalRef.current = terminal
    const fitAddon = new FitAddon()
    terminal.loadAddon(fitAddon)
    terminal.open(container)
    fitAddon.fit()

    // 패널 크기가 바뀌거나 다른 탭에서 돌아와 보이게 되면 터미널 칸 수를 다시 맞춘다
    const resizeObserver = new ResizeObserver(() => {
      if (container.offsetWidth > 0) {
        fitAddon.fit()
      }
    })
    resizeObserver.observe(container)

    terminal.writeln(WELCOME_MESSAGE)
    const lineEditor = createLineEditor(terminal, (currentDirectory) => ({
      newsCategories: newsCategoriesRef.current,
      currentDirectory,
      fileSystem: fileSystemRef.current,
    }))
    lineEditor.writePrompt()
    // macOS의 ⌘←/⌘→는 xterm.js가 아무 값도 보내지 않아서 Home/End로 바꿔 준다
    terminal.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown' || !event.metaKey) {
        return true
      }
      if (event.key === 'ArrowLeft') {
        lineEditor.handleInput(LINE_START_KEYS[0])
        return false
      }
      if (event.key === 'ArrowRight') {
        lineEditor.handleInput(LINE_END_KEYS[0])
        return false
      }
      return true
    })
    const dataListener = terminal.onData(lineEditor.handleInput)

    return () => {
      dataListener.dispose()
      resizeObserver.disconnect()
      terminal.dispose()
    }
  }, [])

  // 색 테마를 바꾸면 터미널 색도 바꾼다. 터미널을 처음 만들 때도 여기서 색이 정해진다
  useEffect(() => {
    if (terminalRef.current !== undefined && terminalColors !== undefined) {
      terminalRef.current.options.theme = terminalColors
    }
  }, [terminalColors])

  return <div ref={containerRef} className={styles.terminal} />
}

// 한 줄 입력(글자 쓰기, 지우기, 커서 이동, 이전 명령 불러오기)과 명령 결과 표시를 처리한다
function createLineEditor(
  terminal: Terminal,
  getCommandContext: (currentDirectory: string) => CommandContext,
) {
  let currentLine = ''
  // 커서가 currentLine의 몇 번째 글자 앞에 있는지 (한글도 한 글자로 센다)
  let cursorIndex = 0
  // 지금 폴더. cd로 바뀌고 프롬프트에 이름이 보인다
  let currentDirectory = ROOT_PATH
  const history: string[] = []
  let historyIndex = 0
  let promptMarker: IMarker | undefined
  let pendingDecoration: IDecoration | undefined

  // 실행을 기다리는 프롬프트 줄에는 ○, 실행이 끝나면 성공 ● 또는 실패 ⊗로 바꾼다.
  // 빈 줄이나 Ctrl+C면 표시를 지운다
  const finishPrompt = (state: CommandState | undefined) => {
    pendingDecoration?.dispose()
    if (promptMarker !== undefined && state !== undefined) {
      addDecoration(terminal, promptMarker, state)
    }
  }

  // 명령이 실행되는 동안과, 다음 프롬프트가 실제로 찍히기 전까지는 입력을 바로 처리하지 않는다.
  // (write는 비동기라서 프롬프트가 찍힌 뒤에 그 줄을 표시해야 위치가 맞는다)
  // 그 사이에 들어온 입력(빠른 타이핑, 붙여넣기)은 모아 뒀다가 프롬프트가 찍힌 뒤 처리한다
  let isBusy = false
  const queuedInputs: string[] = []

  const writePrompt = () => {
    isBusy = true
    terminal.write(toPrompt(currentDirectory), () => {
      promptMarker = terminal.registerMarker(0)
      pendingDecoration = addDecoration(terminal, promptMarker, 'incomplete')
      isBusy = false
      queuedInputs.splice(0).forEach(handleInput)
    })
  }

  const writeInput = (text: string) => {
    terminal.write(`${BOLD}${text}${NORMAL_WEIGHT}`)
  }

  const moveCursorLeft = (width: number) => {
    if (width > 0) {
      terminal.write(`\x1b[${width}D`)
    }
  }

  const moveCursorRight = (width: number) => {
    if (width > 0) {
      terminal.write(`\x1b[${width}C`)
    }
  }

  // 커서 뒤 글자를 다시 쓰고 커서를 제자리로 돌린다.
  // 지운 글자가 있으면 그 폭만큼 빈칸으로 덮어 남은 글자를 지운다
  const redrawAfterCursor = (erasedWidth: number) => {
    const rest = [...currentLine].slice(cursorIndex).join('')
    writeInput(rest + ' '.repeat(erasedWidth))
    moveCursorLeft(getTextWidth(rest) + erasedWidth)
  }

  const moveCursorTo = (nextIndex: number) => {
    const characters = [...currentLine]
    if (nextIndex < cursorIndex) {
      moveCursorLeft(
        getTextWidth(characters.slice(nextIndex, cursorIndex).join('')),
      )
    } else {
      moveCursorRight(
        getTextWidth(characters.slice(cursorIndex, nextIndex).join('')),
      )
    }
    cursorIndex = nextIndex
  }

  const replaceLine = (line: string) => {
    const previousWidth = getTextWidth(currentLine)
    moveCursorTo(0)
    currentLine = line
    redrawAfterCursor(Math.max(previousWidth - getTextWidth(line), 0))
    moveCursorTo([...line].length)
  }

  const insertText = (text: string) => {
    const characters = [...currentLine]
    currentLine =
      characters.slice(0, cursorIndex).join('') +
      text +
      characters.slice(cursorIndex).join('')
    writeInput(text)
    cursorIndex += [...text].length
    redrawAfterCursor(0)
  }

  const eraseBeforeCursor = () => {
    if (cursorIndex === 0) {
      return
    }
    const characters = [...currentLine]
    const [erased] = characters.splice(cursorIndex - 1, 1)
    const erasedWidth = getTextWidth(erased)
    moveCursorLeft(erasedWidth)
    currentLine = characters.join('')
    cursorIndex -= 1
    redrawAfterCursor(erasedWidth)
  }

  const runCurrentLine = async () => {
    isBusy = true
    terminal.write('\r\n')
    const isEmptyLine = currentLine.trim() === ''
    if (!isEmptyLine) {
      history.push(currentLine)
    }
    historyIndex = history.length

    const result = await runTerminalCommand(
      currentLine,
      getCommandContext(currentDirectory),
    )
    if (result.nextDirectory !== undefined) {
      currentDirectory = result.nextDirectory
    }
    // 빈 줄은 VSCode처럼 결과 표시를 하지 않는다
    finishPrompt(isEmptyLine ? undefined : result.isError ? 'error' : 'success')
    if (result.shouldClear) {
      terminal.clear()
    }
    result.lines.forEach((line) => terminal.writeln(line))
    currentLine = ''
    cursorIndex = 0
    writePrompt()
  }

  const handleInput = (data: string) => {
    if (isBusy) {
      queuedInputs.push(data)
      return
    }
    if (data === ENTER) {
      // 커서가 중간에 있어도 결과는 줄 끝 다음부터 찍는다
      moveCursorTo([...currentLine].length)
      void runCurrentLine()
      return
    }
    if (data === BACKSPACE) {
      eraseBeforeCursor()
      return
    }
    if (data === CTRL_C) {
      moveCursorTo([...currentLine].length)
      terminal.write('^C\r\n')
      finishPrompt(undefined)
      currentLine = ''
      cursorIndex = 0
      writePrompt()
      return
    }
    if (data === ARROW_LEFT && cursorIndex > 0) {
      moveCursorTo(cursorIndex - 1)
      return
    }
    if (data === ARROW_RIGHT && cursorIndex < [...currentLine].length) {
      moveCursorTo(cursorIndex + 1)
      return
    }
    if (LINE_START_KEYS.includes(data)) {
      moveCursorTo(0)
      return
    }
    if (LINE_END_KEYS.includes(data)) {
      moveCursorTo([...currentLine].length)
      return
    }
    if (data === ARROW_UP && historyIndex > 0) {
      historyIndex -= 1
      replaceLine(history[historyIndex])
      return
    }
    if (data === ARROW_DOWN && historyIndex < history.length) {
      historyIndex += 1
      replaceLine(history[historyIndex] ?? '')
      return
    }
    // 방향키 같은 나머지 특수 키는 무시하고, 글자(붙여넣기·한글 조합 포함)만 받는다
    if (data.startsWith(ESCAPE_PREFIX) || data < ' ') {
      return
    }
    insertText(data)
  }

  return { writePrompt, handleInput }
}

// VSCode처럼 프롬프트 줄 왼쪽 여백에 명령 상태 아이콘을 그린다
function addDecoration(
  terminal: Terminal,
  marker: IMarker,
  state: CommandState,
): IDecoration | undefined {
  const decoration = terminal.registerDecoration({ marker, x: 0 })
  decoration?.onRender((element) => {
    element.classList.add(
      'codicon',
      `codicon-terminal-decoration-${state}`,
      styles.decoration,
      styles[state],
    )
  })
  return decoration
}
