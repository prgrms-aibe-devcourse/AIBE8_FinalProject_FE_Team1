import { toNewsCodeStyle, type NewsCodeStyle } from '../shared/newsCodeStyles'
import {
  getNodeName,
  getParentPath,
  ROOT_PATH,
  type ExplorerNode,
} from './useExplorerTree'
import {
  failure,
  success,
  type CommandResult,
  type CommandUsage,
} from './terminalCommand'

// 터미널이 탐색기와 같은 폴더 구조를 보는 창구 (와이어프레임 P-05a, 요구사항 UI-17)
export type TerminalFileSystem = {
  // 폴더 안의 파일·폴더. 탐색기와 같은 순서(폴더 먼저)
  getChildren: (folderPath: string) => ExplorerNode[]
  // 파일 내용. 뉴스 파일은 끝까지 불러온 뉴스 배열, 나머지는 에디터에 열리는 내용.
  // 뉴스는 남은 기사를 서버에서 더 받아야 해서 Promise로 돌려준다
  readFile: (filePath: string) => Promise<string>
  // 뉴스 파일이면 지금까지 불러온 뉴스 배열, 아니면 undefined. grep·head가 쓴다 (서버에 더 묻지 않음)
  readLoadedNewsFile: (filePath: string) => string | undefined
}

export const FILE_COMMAND_USAGE: CommandUsage[] = [
  { syntax: 'ls [폴더]', description: '폴더 목록', example: 'ls src/news' },
  {
    syntax: 'cd <폴더>',
    description: '폴더 이동 (cd .. 위로, cd 처음 폴더로)',
    example: 'cd src/news',
  },
  {
    syntax: 'cat <파일>',
    description: '파일 내용 보기',
    example: 'cat ai.tsx',
  },
  {
    syntax: 'head <파일>',
    description: '기사 제목만 10개',
    example: 'head ai.tsx',
  },
  {
    syntax: 'grep <키워드> [경로]',
    description: '지금 폴더 아래 기사 제목·요약에서 찾기',
    example: 'grep 출시 src/news',
  },
]

// head가 보여 주는 기사 수 (진짜 head와 같은 기본값)
const HEAD_COUNT = 10

const BLUE_BOLD = '\x1b[1;34m'
const GREEN = '\x1b[32m'
const ORANGE = '\x1b[38;2;206;145;120m'
const LIGHT_BLUE = '\x1b[38;2;156;220;254m'
const KEYWORD_BLUE = '\x1b[38;2;86;156;214m'
const MAGENTA = '\x1b[35m'
const YELLOW = '\x1b[33m'
const RED_BOLD = '\x1b[1;31m'
const DIM = '\x1b[2m'
const RESET = '\x1b[0m'

// cd·ls·cat 결과. cd는 이동한 폴더(nextDirectory)를 같이 돌려준다
export type FileCommandResult = CommandResult & { nextDirectory?: string }

export function isFileCommand(name: string): boolean {
  return ['cd', 'ls', 'cat', 'head', 'grep'].includes(name)
}

// 'cd src/news'처럼 들어온 명령을 지금 폴더(currentDirectory) 기준으로 실행한다
export async function runFileCommand(
  name: string,
  args: string[],
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): Promise<FileCommandResult> {
  const target = args.join(' ')
  if (name === 'cd') {
    return changeDirectory(target, currentDirectory, fileSystem)
  }
  if (name === 'ls') {
    return listDirectory(target, currentDirectory, fileSystem)
  }
  if (name === 'head') {
    return showHead(target, currentDirectory, fileSystem)
  }
  if (name === 'grep') {
    return searchArticles(args, currentDirectory, fileSystem)
  }
  return showFile(target, currentDirectory, fileSystem)
}

function changeDirectory(
  target: string,
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): FileCommandResult {
  // 'cd'만 치면 진짜 터미널처럼 처음 폴더(워크스페이스 맨 위)로 간다
  const path = target === '' ? ROOT_PATH : resolvePath(currentDirectory, target)
  const kind = findKind(path, fileSystem)
  if (kind === undefined) {
    return failure(`cd: no such file or directory: ${target}`)
  }
  if (kind === 'file') {
    return failure(`cd: not a directory: ${target}`)
  }
  return { ...success([]), nextDirectory: path }
}

function listDirectory(
  target: string,
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): CommandResult {
  const path = resolvePath(currentDirectory, target)
  const kind = findKind(path, fileSystem)
  if (kind === undefined) {
    return failure(`ls: no such file or directory: ${target}`)
  }
  // 파일을 ls 하면 진짜 터미널처럼 그 파일 이름만 보여 준다
  if (kind === 'file') {
    return success([getNodeName(path)])
  }
  const names = fileSystem.getChildren(path).map((node) =>
    // 폴더는 파란색 굵은 글씨에 끝에 '/' (와이어프레임 P-05a)
    node.kind === 'folder' ? `${BLUE_BOLD}${node.name}/${RESET}` : node.name,
  )
  return success(names.length === 0 ? [] : [names.join('    ')])
}

async function showFile(
  target: string,
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): Promise<CommandResult> {
  if (target === '') {
    return failure('usage: cat <파일>')
  }
  const path = resolvePath(currentDirectory, target)
  const kind = findKind(path, fileSystem)
  if (kind === undefined) {
    return failure(`cat: No such file or directory: ${target}`)
  }
  if (kind === 'folder') {
    return failure(`cat: Is a directory: ${target}`)
  }
  const content = await fileSystem.readFile(path)
  // 파일 언어(.tsx·.java·.py …)에 따라 주석 기호가 달라서 그 언어 모양으로 색칠한다 (#157)
  const style = toNewsCodeStyle(path)
  return success(content.split('\n').map((line) => colorizeLine(line, style)))
}

// head <파일>: 뉴스 파일이면 기사 제목만 최신 10개, 아니면 진짜 head처럼 앞 10줄 (12/8 결정)
async function showHead(
  target: string,
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): Promise<CommandResult> {
  if (target === '') {
    return failure('usage: head <파일>')
  }
  const path = resolvePath(currentDirectory, target)
  const kind = findKind(path, fileSystem)
  if (kind === undefined) {
    return failure(`head: No such file or directory: ${target}`)
  }
  if (kind === 'folder') {
    return failure(`head: Is a directory: ${target}`)
  }
  const newsContent = fileSystem.readLoadedNewsFile(path)
  if (newsContent === undefined) {
    const content = await fileSystem.readFile(path)
    const style = toNewsCodeStyle(path)
    return success(
      content
        .split('\n')
        .slice(0, HEAD_COUNT)
        .map((line) => colorizeLine(line, style)),
    )
  }
  const titles = findArticleTexts(newsContent, toNewsCodeStyle(path))
    .filter((text) => text.field === 'title')
    .slice(0, HEAD_COUNT)
  if (titles.length === 0) {
    return success([`${DIM}// 아직 기사가 없습니다${RESET}`])
  }
  return success(
    titles.map(
      (title, index) =>
        `${YELLOW}${String(index + 1).padStart(3)}${RESET}  ${title.text}`,
    ),
  )
}

// grep <키워드> [경로]: 지금 폴더(또는 경로) 아래 뉴스 파일에서 제목·요약에 키워드가 든 줄을 찾는다.
// 화면에 받아 둔 기사에서 찾는다. 서버에서 기간 전체를 찾는 건 news grep (서비스 정책 「터미널 명령어」)
function searchArticles(
  args: string[],
  currentDirectory: string,
  fileSystem: TerminalFileSystem,
): CommandResult {
  // 마지막 단어가 있는 파일·폴더면 경로로 본다. 'grep 엔비디아 ai.tsx' → 키워드 '엔비디아', 경로 'ai.tsx'
  const lastArg = args.at(-1) ?? ''
  const hasPath =
    args.length >= 2 &&
    findKind(resolvePath(currentDirectory, lastArg), fileSystem) !== undefined
  const keyword = (hasPath ? args.slice(0, -1) : args).join(' ')
  if (keyword === '') {
    return failure('usage: grep <키워드> [경로]')
  }
  const searchRoot = hasPath
    ? resolvePath(currentDirectory, lastArg)
    : currentDirectory

  const lowerKeyword = keyword.toLowerCase()
  const lines = collectFilePaths(searchRoot, fileSystem).flatMap((path) => {
    const newsContent = fileSystem.readLoadedNewsFile(path)
    if (newsContent === undefined) {
      return []
    }
    return findArticleTexts(newsContent, toNewsCodeStyle(path))
      .filter((text) => text.text.toLowerCase().includes(lowerKeyword))
      .map(
        (text) =>
          `${MAGENTA}${toRelativePath(currentDirectory, path)}${RESET}:${GREEN}${text.lineNumber}${RESET}  ${highlight(text.text, keyword)}`,
      )
  })
  if (lines.length === 0) {
    return failure(`grep: '${keyword}'가 들어간 기사가 없습니다`)
  }
  return success(lines)
}

type ArticleText = {
  field: 'title' | 'content'
  text: string
  lineNumber: number
}

// 뉴스 배열 글에서 기사 제목·요약 줄만 뽑는다. 줄 번호는 에디터와 같다.
// style: 파일 언어마다 제목 줄 모양이 달라서(title: "…", .title("…"), "title": "…") 그 언어 모양으로 찾는다 (#157)
function findArticleTexts(
  content: string,
  style: NewsCodeStyle,
): ArticleText[] {
  return content.split('\n').flatMap((line, index) => {
    const match = style.articleTextLine.exec(line)
    if (match === null) {
      return []
    }
    return [
      {
        field: match[2] as ArticleText['field'],
        text: JSON.parse(`"${match[3]}"`) as string,
        lineNumber: index + 1,
      },
    ]
  })
}

// 폴더 안의 모든 파일 경로 (하위 폴더까지). 파일 경로를 주면 그 파일 하나
function collectFilePaths(
  path: string,
  fileSystem: TerminalFileSystem,
): string[] {
  if (findKind(path, fileSystem) === 'file') {
    return [path]
  }
  return fileSystem
    .getChildren(path)
    .flatMap((node) =>
      node.kind === 'file'
        ? [node.path]
        : collectFilePaths(node.path, fileSystem),
    )
}

// 'src/news/ai.tsx'를 지금 폴더 'src' 기준으로 → 'news/ai.tsx'
function toRelativePath(currentDirectory: string, path: string): string {
  if (currentDirectory === ROOT_PATH) {
    return path
  }
  return path.startsWith(`${currentDirectory}/`)
    ? path.slice(currentDirectory.length + 1)
    : path
}

// 줄 안의 키워드를 진짜 grep처럼 빨간 굵은 글씨로 (대소문자 구분 없이)
function highlight(text: string, keyword: string): string {
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(
    new RegExp(escapedKeyword, 'gi'),
    (match) => `${RED_BOLD}${match}${RESET}`,
  )
}

// 지금 폴더 기준으로 경로를 푼다. 'src/news', '../src', '/src/news'(맨 위부터), '.', '~' 를 알아본다
export function resolvePath(currentDirectory: string, target: string): string {
  const isFromRoot = target.startsWith('/') || target.startsWith('~')
  const segments = isFromRoot
    ? []
    : currentDirectory.split('/').filter((segment) => segment !== '')
  target
    .replace(/^~/, '')
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.')
    .forEach((segment) => {
      if (segment === '..') {
        segments.pop()
      } else {
        segments.push(segment)
      }
    })
  return segments.join('/')
}

// 경로가 파일인지 폴더인지. 없으면 undefined. 워크스페이스 맨 위('')는 폴더다
function findKind(
  path: string,
  fileSystem: TerminalFileSystem,
): ExplorerNode['kind'] | undefined {
  if (path === ROOT_PATH) {
    return 'folder'
  }
  return fileSystem
    .getChildren(getParentPath(path))
    .find((node) => node.path === path)?.kind
}

// cat 결과를 에디터처럼 색칠한다: 주석은 초록, 문자열은 주황, 'title:' 같은 키는 하늘색, const는 파랑.
// 주석 기호는 파일 언어를 따른다 (Python은 #, 나머지는 //)
function colorizeLine(line: string, style: NewsCodeStyle): string {
  if (line.trimStart().startsWith(style.commentPrefix)) {
    return `${GREEN}${line}${RESET}`
  }
  return line
    .replace(/"(?:[^"\\]|\\.)*"/g, (text) => `${ORANGE}${text}${RESET}`)
    .replace(/^(\s*)(\w+):/, `$1${LIGHT_BLUE}$2${RESET}:`)
    .replace(/^const\b/, `${KEYWORD_BLUE}const${RESET}`)
}
