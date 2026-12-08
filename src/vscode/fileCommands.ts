import {
  getNodeName,
  getParentPath,
  ROOT_PATH,
  type ExplorerNode,
} from './useExplorerTree'
import { failure, success, type CommandResult } from './terminalCommand'

// 터미널이 탐색기와 같은 폴더 구조를 보는 창구 (와이어프레임 P-05a, 요구사항 UI-17)
export type TerminalFileSystem = {
  // 폴더 안의 파일·폴더. 탐색기와 같은 순서(폴더 먼저)
  getChildren: (folderPath: string) => ExplorerNode[]
  // 파일 내용. 뉴스 파일은 끝까지 불러온 뉴스 배열, 나머지는 에디터에 열리는 내용.
  // 뉴스는 남은 기사를 서버에서 더 받아야 해서 Promise로 돌려준다
  readFile: (filePath: string) => Promise<string>
}

// 한글은 터미널에서 두 칸을 차지해서, 설명이 'news ls' 줄과 같은 칸에서 시작하도록 띄어쓰기를 맞췄다
export const FILE_COMMAND_USAGE = [
  'ls [폴더]            폴더 목록',
  'cd <폴더>            폴더 이동 (cd .. 위로, cd 처음 폴더로)',
  'cat <파일>           파일 내용 보기',
]

const BLUE_BOLD = '\x1b[1;34m'
const GREEN = '\x1b[32m'
const ORANGE = '\x1b[38;2;206;145;120m'
const LIGHT_BLUE = '\x1b[38;2;156;220;254m'
const KEYWORD_BLUE = '\x1b[38;2;86;156;214m'
const RESET = '\x1b[0m'

// cd·ls·cat 결과. cd는 이동한 폴더(nextDirectory)를 같이 돌려준다
export type FileCommandResult = CommandResult & { nextDirectory?: string }

export function isFileCommand(name: string): boolean {
  return name === 'cd' || name === 'ls' || name === 'cat'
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
  return success(content.split('\n').map(colorizeLine))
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

// cat 결과를 에디터처럼 색칠한다: 주석은 초록, 문자열은 주황, 'title:' 같은 키는 하늘색, const는 파랑
function colorizeLine(line: string): string {
  if (line.trimStart().startsWith('//')) {
    return `${GREEN}${line}${RESET}`
  }
  return line
    .replace(/"(?:[^"\\]|\\.)*"/g, (text) => `${ORANGE}${text}${RESET}`)
    .replace(/^(\s*)(\w+):/, `$1${LIGHT_BLUE}$2${RESET}:`)
    .replace(/^const\b/, `${KEYWORD_BLUE}const${RESET}`)
}
