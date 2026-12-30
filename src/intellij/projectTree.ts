import {
  getNodeName,
  isInside,
  type ExplorerNode,
} from '../vscode/useExplorerTree'
import type { FileKind } from './fileKinds'

const JAVA_SOURCE_ROOT = 'src/main/java'
const JAVA_EXTENSION = '.java'

const FOLDER_KINDS: Record<string, FileKind> = {
  'src/main': 'module',
  'src/test': 'module',
  [JAVA_SOURCE_ROOT]: 'sourceFolder',
  'src/main/resources': 'resourcesFolder',
  'src/test/java': 'testFolder',
}

// Project 창의 한 줄: 실제 노드와 화면에 보일 이름, 아이콘 종류
export type ProjectRow = {
  node: ExplorerNode
  label: string
  kind: FileKind
}

// 폴더 하나의 자식들을 Project 창의 줄로 바꾼다.
// Java 소스 폴더 안에서는 중간의 빈 패키지를 한 줄로 합친다 (com → dashboard는 'com.dashboard')
export function toProjectRows(
  getChildren: (parentPath: string) => ExplorerNode[],
  parentPath: string,
): ProjectRow[] {
  return getChildren(parentPath).map((child) => {
    if (child.kind === 'file') {
      return {
        node: child,
        label: toFileLabel(child.name),
        kind: toFileKind(child.name),
      }
    }
    if (!isInside(child.path, JAVA_SOURCE_ROOT)) {
      return {
        node: child,
        label: child.name,
        kind: FOLDER_KINDS[child.path] ?? 'folder',
      }
    }
    const node = toInnermostPackage(getChildren, child)
    return {
      node,
      label: node.path.slice(parentPath.length + 1).replaceAll('/', '.'),
      kind: 'package',
    }
  })
}

// 안에 폴더 하나만 들어 있는 패키지는 건너뛰고, 내용이 있는 가장 안쪽 패키지를 찾는다
function toInnermostPackage(
  getChildren: (parentPath: string) => ExplorerNode[],
  folder: ExplorerNode,
): ExplorerNode {
  const children = getChildren(folder.path)
  const hasOnlyOneFolder =
    children.length === 1 && children[0].kind === 'folder'
  return hasOnlyOneFolder
    ? toInnermostPackage(getChildren, children[0])
    : folder
}

// Project 창과 상태 바는 Java 클래스를 확장자 없이 보여 준다
export function toFileLabel(fileName: string): string {
  return fileName.endsWith(JAVA_EXTENSION)
    ? fileName.slice(0, -JAVA_EXTENSION.length)
    : fileName
}

const FILE_KINDS_BY_EXTENSION: Record<string, FileKind> = {
  java: 'class',
  gradle: 'groovy',
  yml: 'config',
  yaml: 'config',
  md: 'markdown',
  html: 'html',
  css: 'css',
  json: 'json',
  js: 'javaScript',
  mjs: 'javaScript',
  jsx: 'javaScript',
  ts: 'typeScript',
  tsx: 'typeScript',
  vue: 'vue',
  py: 'python',
  sql: 'sql',
  sh: 'shell',
  toml: 'toml',
  gitignore: 'gitignore',
}

export function toFileKind(path: string): FileKind {
  const fileName = getNodeName(path)
  if (fileName.endsWith(`Application${JAVA_EXTENSION}`)) {
    return 'runnableClass'
  }
  const extension = fileName.split('.').pop() ?? ''
  return FILE_KINDS_BY_EXTENSION[extension] ?? 'text'
}
