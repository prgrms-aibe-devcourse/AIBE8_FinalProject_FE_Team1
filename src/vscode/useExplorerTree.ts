import { useState } from 'react'
import { JOB_FILES, toJobFilePath } from '../domains/job/jobFiles'
import type { TechBlogCompany } from '../domains/blog/techBlogFile'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { EASY_README_PATH, README_PATH } from './workspaceFiles'
import type { WorkspaceLayout } from './workspaceLayout'

export type ExplorerNodeKind = 'file' | 'folder'

export type ExplorerNode = {
  path: string
  name: string
  kind: ExplorerNodeKind
  // true면 같은 폴더에서 이름순과 상관없이 맨 아래에 둔다 (뉴스 폴더의 기타 카테고리 파일)
  sortLast?: boolean
}

// 기타 카테고리는 주제가 아니라 다른 카테고리에 안 맞는 기사를 모은 곳이라 뉴스 폴더 맨 아래에 둔다 (#153).
// 파일 이름(etc.tsx, Etc.java)은 테마마다 달라서 서버가 주는 카테고리 값으로 고른다
const SORT_LAST_NEWS_CATEGORY = 'ETC'

// 워크스페이스 맨 위의 경로. 'src/news/ai.tsx'의 부모는 'src/news', 'src'의 부모는 ''
export const ROOT_PATH = ''

// 처음부터 있는 폴더·파일: 프로젝트 파일, 기술 블로그 회사 파일, 테크 피드 파일, 뉴스 카테고리 파일, 구독한 키워드 기사 파일 (경로는 workspaceLayout.ts).
// 폴더는 따로 적지 않아도 파일 경로에서 만든다 ('src/news/ai.tsx' → src, src/news 폴더)
function toBuiltInNodes(
  categories: NewsCategory[],
  companies: TechBlogCompany[],
  layout: WorkspaceLayout,
): ExplorerNode[] {
  const newsFileNodes = categories.map((category): ExplorerNode => {
    const path = layout.newsFilePath(category)
    return {
      path,
      name: getNodeName(path),
      kind: 'file',
      sortLast: category.category === SORT_LAST_NEWS_CATEGORY,
    }
  })
  const otherFilePaths = [
    // 도움말 파일 (개발자용·비개발자용)
    README_PATH,
    EASY_README_PATH,
    ...layout.projectFiles.map((file) => file.path),
    ...companies.map(layout.techBlogFilePath),
    layout.hackerNewsFilePath,
    layout.geekNewsFilePath,
    // 테크 피드 subscription 폴더의 키워드 목록 파일과 구독한 글 파일
    layout.techFeedKeywordsFilePath,
    layout.techFeedSubscribedFilePath,
    // 뉴스 폴더 안 subscription 폴더에 있다. 로그인 전에도 파일은 보인다
    layout.subscribedNewsFilePath,
    // 같은 subscription 폴더의 키워드 파일 (#177). 로그인 전에도 보이고, 키워드 목록도 보인다
    layout.keywordFilePath,
    // 채용공고 폴더의 직무 파일 10개
    ...JOB_FILES.map(({ category }) =>
      toJobFilePath(layout.jobsFolderPath, category),
    ),
  ]
  const filePaths = [
    ...otherFilePaths,
    ...newsFileNodes.map((node) => node.path),
  ]
  // 뉴스나 기술 블로그 회사 목록이 아직 안 와도 그 폴더는 보이게 한다
  // 빈 폴더도 부모 폴더까지 만든다 ('src/test/java' → src, src/test)
  const leafFolderPaths = [
    ...layout.emptyFolderPaths,
    layout.newsFolderPath,
    layout.techBlogFolderPath,
    layout.jobsFolderPath,
  ]
  const folderPaths = new Set([
    ...leafFolderPaths,
    ...[...leafFolderPaths, ...filePaths].flatMap(toAncestorPaths),
  ])
  return [
    ...[...folderPaths].map((path): ExplorerNode => ({
      path,
      name: getNodeName(path),
      kind: 'folder',
    })),
    ...otherFilePaths.map((path): ExplorerNode => ({
      path,
      name: getNodeName(path),
      kind: 'file',
    })),
    ...newsFileNodes,
  ]
}

// 'src/news/ai.tsx' → ['src', 'src/news']
function toAncestorPaths(path: string): string[] {
  const ancestors: string[] = []
  for (
    let parentPath = getParentPath(path);
    parentPath !== ROOT_PATH;
    parentPath = getParentPath(parentPath)
  ) {
    ancestors.push(parentPath)
  }
  return ancestors
}

// 탐색기의 파일·폴더 목록. 프로젝트 폴더·파일은 처음부터 있고, 뉴스 파일은 받아온 뉴스로 만든다
// (뉴스가 늦게 와도 화면에서 만든 파일은 남는다). 화면에서 만든 파일은 서버에 저장하지 않는다
// layout: 지금 폴더 구조 테마의 파일 배치 (#137)
export function useExplorerTree(
  categories: NewsCategory[],
  companies: TechBlogCompany[],
  layout: WorkspaceLayout,
) {
  // [React] useState: 사용자가 탐색기에서 직접 만든 파일·폴더 목록을 기억한다
  const [createdNodes, setCreatedNodes] = useState<ExplorerNode[]>([])
  // 처음부터 있는 것들(프로젝트 파일 + 뉴스 파일). 이름 바꾸기·삭제를 막는다
  const builtInNodes = toBuiltInNodes(categories, companies, layout)
  const nodes = [...builtInNodes, ...createdNodes]

  const getChildren = (parentPath: string) =>
    nodes
      .filter((node) => getParentPath(node.path) === parentPath)
      .sort(compareFoldersFirst)

  // 이름이 비었거나, '/'가 들어갔거나, 같은 폴더에 같은 이름이 있으면 만들지 않는다
  const createNode = (
    parentPath: string,
    name: string,
    kind: ExplorerNodeKind,
  ): string | undefined => {
    const trimmedName = name.trim()
    const path = joinPath(parentPath, trimmedName)
    if (!isValidName(trimmedName) || hasNode(path)) {
      return undefined
    }
    setCreatedNodes([...createdNodes, { path, name: trimmedName, kind }])
    return path
  }

  // 폴더 이름을 바꾸면 안에 있는 파일 경로도 같이 바뀐다
  const renameNode = (path: string, newName: string): string | undefined => {
    const trimmedName = newName.trim()
    const newPath = joinPath(getParentPath(path), trimmedName)
    if (isProtected(path) || !isValidName(trimmedName) || hasNode(newPath)) {
      return undefined
    }
    setCreatedNodes(
      createdNodes.map((node) => {
        if (node.path === path) {
          return { ...node, path: newPath, name: trimmedName }
        }
        if (isInside(node.path, path)) {
          return { ...node, path: newPath + node.path.slice(path.length) }
        }
        return node
      }),
    )
    return newPath
  }

  const deleteNode = (path: string): boolean => {
    if (isProtected(path)) {
      return false
    }
    setCreatedNodes(
      createdNodes.filter(
        (node) => node.path !== path && !isInside(node.path, path),
      ),
    )
    return true
  }

  const hasNode = (path: string) => nodes.some((node) => node.path === path)

  // 프로젝트 폴더·파일과 뉴스 폴더·파일은 이름 바꾸기·삭제를 막는다
  const isProtected = (path: string) =>
    builtInNodes.some((node) => node.path === path)

  // 사용자가 탐색기에서 직접 만든 파일·폴더인지
  const isCreatedNode = (path: string) =>
    createdNodes.some((node) => node.path === path)

  // 직접 만든 파일·폴더를 모두 지운다. 폴더 구조 테마를 바꾸면 다른 프로젝트가 되므로 지운다 (#70)
  const clearCreatedNodes = () => setCreatedNodes([])

  return {
    // 직접 만든 파일·폴더가 하나라도 있는지
    hasCreatedNodes: createdNodes.length > 0,
    getChildren,
    createNode,
    renameNode,
    deleteNode,
    isProtected,
    isCreatedNode,
    clearCreatedNodes,
  }
}

export function getParentPath(path: string): string {
  const lastSlashIndex = path.lastIndexOf('/')
  return lastSlashIndex === -1 ? ROOT_PATH : path.slice(0, lastSlashIndex)
}

export function getNodeName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

export function isInside(path: string, folderPath: string): boolean {
  return path.startsWith(`${folderPath}/`)
}

function joinPath(parentPath: string, name: string): string {
  return parentPath === ROOT_PATH ? name : `${parentPath}/${name}`
}

function isValidName(name: string): boolean {
  return name !== '' && !name.includes('/')
}

// 폴더가 먼저, 그다음 맨 아래 표시(sortLast)가 없는 것이 먼저, 마지막으로 이름순
function compareFoldersFirst(left: ExplorerNode, right: ExplorerNode): number {
  if (left.kind !== right.kind) {
    return left.kind === 'folder' ? -1 : 1
  }
  if (Boolean(left.sortLast) !== Boolean(right.sortLast)) {
    return left.sortLast ? 1 : -1
  }
  return left.name.localeCompare(right.name)
}
