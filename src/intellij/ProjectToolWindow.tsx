import {
  Fragment,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { ContextMenu, type ContextMenuItem } from '../vscode/ContextMenu'
import { NameInput } from '../vscode/NameInput'
import { ROOT_PATH } from '../vscode/useExplorerTree'
import { useExplorerView } from '../vscode/useExplorerView'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { WORKSPACE_NAME } from '../vscode/workspaceFiles'
import { isDoubleClick } from './doubleClick'
import type { FileKind } from './fileKinds'
import { FileKindIcon } from './FileKindIcon'
import { IdeIcon } from './IdeIcon'
import { toProjectRows } from './projectTree'
import { ToolWindowAction } from './ToolWindowAction'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './ProjectToolWindow.module.css'

type ProjectToolWindowProps = {
  workbench: WorkbenchState
  // Commit 창을 보고 있거나 왼쪽 창이 닫혀 있으면 true. 없애지 않고 숨겨서 펼친 폴더가 남아 있게 한다
  isHidden: boolean
  // 메뉴 File → New File을 골랐을 때 먼저 부른다. 터미널을 크게 보고 있었으면 이 창이 다시 보이게 한다
  onNewFileStart: () => void
}

// 도구 줄 아래로 메뉴가 뜨는 간격
const MENU_GAP_PX = 4

// 왼쪽 Project 창. 한 번 누르면 선택만 되고, 더블 클릭하면 파일은 열리고 폴더는 펼쳐진다.
// 만들기, 이름 바꾸기, 삭제, 우클릭은 VSCode 화면의 탐색기와 같은 훅(useExplorerView)을 써서 똑같이 동작한다
export function ProjectToolWindow({
  workbench,
  isHidden,
  onNewFileStart,
}: ProjectToolWindowProps) {
  const { layout, sideBarWidth } = workbench
  const { getChildren } = workbench.explorerTree
  const explorer = useExplorerView(workbench)
  const { editing, contextMenu, canChange } = explorer
  // [React] useState: + 버튼 메뉴가 뜰 화면 위치. undefined면 메뉴가 닫혀 있다
  const [newMenuPosition, setNewMenuPosition] = useState<{
    x: number
    y: number
  }>()

  // 점 세 개 메뉴가 뜰 화면 위치
  const [optionsPosition, setOptionsPosition] = useState<{
    x: number
    y: number
  }>()

  // [React] useImperativeHandle: useWorkbench의 메뉴 동작이 explorerHandleRef로 startNewFile을 부를 수 있게 한다
  useImperativeHandle(workbench.explorerHandleRef, () => ({
    startNewFile: () => {
      onNewFileStart()
      explorer.startCreate('file', explorer.selectedPath)
    },
  }))

  const openOptions = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    const button = event.currentTarget.getBoundingClientRect()
    setOptionsPosition({ x: button.left, y: button.bottom + MENU_GAP_PX })
  }

  const openNewMenu = (event: MouseEvent<HTMLButtonElement>) => {
    // 이 클릭이 창 전체까지 올라가면 메뉴가 "바깥을 눌렀다"고 보고 바로 닫히므로 막는다
    event.stopPropagation()
    const button = event.currentTarget.getBoundingClientRect()
    setNewMenuPosition({ x: button.left, y: button.bottom + MENU_GAP_PX })
  }

  // 새로 만들기 항목. + 버튼 메뉴와 우클릭 메뉴의 New가 같이 쓴다
  const toNewItems = (targetPath: string | undefined): ContextMenuItem[] => [
    { label: 'File', onSelect: () => explorer.startCreate('file', targetPath) },
    {
      label: 'Directory',
      onSelect: () => explorer.startCreate('folder', targetPath),
    },
  ]

  const toContextMenuItems = (
    targetPath: string | undefined,
  ): ContextMenuItem[] => [
    { label: 'New', submenu: toNewItems(targetPath) },
    'separator',
    { label: 'Copy Path', onSelect: () => explorer.copyPath(targetPath) },
    {
      label: 'Copy Path From Content Root',
      onSelect: () => explorer.copyRelativePath(targetPath),
    },
    'separator',
    {
      label: 'Rename...',
      isDisabled: !canChange(targetPath),
      onSelect: () => canChange(targetPath) && explorer.startRename(targetPath),
    },
    {
      label: 'Delete...',
      isDisabled: !canChange(targetPath),
      onSelect: () =>
        canChange(targetPath) && workbench.deleteExplorerNode(targetPath),
    },
  ]

  // 폴더의 자식들을 그리고, 펼친 폴더면 그 안의 자식들을 한 칸 들여서 또 그린다
  const renderChildren = (parentPath: string, depth: number): ReactNode => (
    <>
      {/* [React] 조건 && 요소: 이 폴더에 새로 만드는 중일 때만 맨 위에 이름 적는 칸을 그린다 */}
      {editing?.mode === 'create' && editing.parentPath === parentPath && (
        <NameInputRow
          depth={depth}
          kind={editing.kind === 'folder' ? 'folder' : 'text'}
          initialName=""
          onSubmit={explorer.submitEditing}
          onCancel={explorer.cancelEditing}
        />
      )}
      {toProjectRows(getChildren, parentPath).map(({ node, label, kind }) => {
        const isFolder = node.kind === 'folder'
        const isOpen = explorer.openFolderPaths.has(node.path)
        return (
          // [React] Fragment: 감싸는 태그 없이 여러 요소를 묶는다. key를 붙이려고 <> 대신 이름을 쓴다
          <Fragment key={node.path}>
            {/* [React] 조건 ? A : B: 이름을 바꾸는 중인 줄은 이름 적는 칸으로 바뀐다 */}
            {editing?.mode === 'rename' && editing.path === node.path ? (
              <NameInputRow
                depth={depth}
                kind={kind}
                initialName={node.name}
                onSubmit={explorer.submitEditing}
                onCancel={explorer.cancelEditing}
              />
            ) : (
              <TreeRow
                depth={depth}
                kind={kind}
                isOpen={isFolder ? isOpen : undefined}
                isSelected={node.path === explorer.highlightedPath}
                onClick={() => explorer.selectPath(node.path)}
                onActivate={() =>
                  isFolder
                    ? explorer.toggleFolder(node.path)
                    : explorer.clickNode(node)
                }
                onContextMenu={(event) =>
                  explorer.openContextMenu(event, node.path)
                }
              >
                {/* 모듈 폴더(main, test) 이름만 굵게 그린다 */}
                {kind === 'module' ? <strong>{label}</strong> : label}
              </TreeRow>
            )}
            {isFolder && isOpen && renderChildren(node.path, depth + 1)}
          </Fragment>
        )
      })}
    </>
  )

  return (
    <section
      className={`${toolWindowStyles.toolWindow} ${styles.projectWindow}`}
      style={{ width: sideBarWidth.size }}
      aria-label="Project"
      hidden={isHidden}
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>
          Project
          <IdeIcon name="chevronDown" />
        </span>
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction
          icon="add"
          label="New File or Directory"
          hasDropdown
          onClick={openNewMenu}
        />
        <div className={toolWindowStyles.separator} />
        <ToolWindowAction
          icon="locate"
          label="Select Opened File"
          onClick={explorer.clearSelection}
        />
        <ToolWindowAction icon="expandAll" label="Expand Selected" />
        <ToolWindowAction
          icon="collapseAll"
          label="Collapse All"
          onClick={explorer.collapseAllFolders}
        />
        <ToolWindowAction
          icon="moreVertical"
          label="Options"
          onClick={openOptions}
        />
        <ToolWindowAction
          icon="hide"
          label="Hide"
          onClick={layout.toggleSideBar}
        />
      </div>
      {/* [React] onContextMenu: 마우스 오른쪽 버튼을 눌렀을 때. 빈 곳을 누르면 맨 위 폴더가 대상이다 */}
      <div
        className={styles.tree}
        role="tree"
        aria-label="Project files"
        onContextMenu={(event) => explorer.openContextMenu(event, undefined)}
      >
        <TreeRow
          depth={0}
          kind="module"
          isOpen={explorer.isRootOpen}
          isSelected={explorer.highlightedPath === ROOT_PATH}
          onClick={() => explorer.selectPath(ROOT_PATH)}
          onActivate={explorer.toggleRoot}
        >
          <strong>{WORKSPACE_NAME}</strong>
          <span className={styles.rootPath}>~/projects/{WORKSPACE_NAME}</span>
        </TreeRow>
        {explorer.isRootOpen && renderChildren(ROOT_PATH, 1)}
        {/* 아래 두 줄은 모양만 있고 눌러도 펼쳐지지 않는다 */}
        <TreeRow depth={0} kind="library" isOpen={false} isSelected={false}>
          External Libraries
        </TreeRow>
        <TreeRow depth={0} kind="scratches" isOpen={false} isSelected={false}>
          Scratches and Consoles
        </TreeRow>
      </div>
      {newMenuPosition && (
        <ContextMenu
          {...newMenuPosition}
          items={toNewItems(explorer.selectedPath)}
          onClose={() => setNewMenuPosition(undefined)}
        />
      )}
      {optionsPosition && (
        <ContextMenu
          {...optionsPosition}
          items={[
            {
              label: 'Reload from Disk',
              onSelect: workbench.reloadNewsFiles,
            },
          ]}
          onClose={() => setOptionsPosition(undefined)}
        />
      )}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={toContextMenuItems(contextMenu.targetPath)}
          onClose={explorer.closeContextMenu}
        />
      )}
    </section>
  )
}

const INDENT_PX = 19

type TreeRowProps = {
  depth: number
  kind: FileKind
  // 폴더가 펼쳐져 있는지. 파일이면 undefined이고 화살표를 그리지 않는다
  isOpen: boolean | undefined
  isSelected: boolean
  // 한 번 눌렀을 때. 줄을 선택한다
  onClick?: () => void
  // 폴더는 펼치고 접고, 파일은 연다. 줄을 더블 클릭하거나, 줄에서 Enter를 누르거나, 폴더의 화살표를 누르면 부른다
  onActivate?: () => void
  onContextMenu?: (event: MouseEvent) => void
  // [React] children: 여는 태그와 닫는 태그 사이에 넣은 내용. 여기서는 줄에 보일 이름이다
  children: ReactNode
}

// 트리의 한 줄. 줄과 화살표를 따로 누를 수 있어야 하는데 버튼 안에는 버튼을 넣을 수 없어서,
// 줄은 <div>로 그리고 키보드 동작을 직접 붙인다
function TreeRow({
  depth,
  kind,
  isOpen,
  isSelected,
  onClick,
  onActivate,
  onContextMenu,
  children,
}: TreeRowProps) {
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는 기억 칸.
  // 이어서 누른 횟수 가운데 화살표까지 누른 횟수다. 줄의 클릭 횟수에서 뺀다
  const chevronClickCountRef = useRef(0)

  // 누를 때마다 줄을 선택하고, 더블 클릭이면 폴더를 여닫거나 파일을 연다.
  // event.detail은 같은 자리에서 쉬지 않고 이어 누른 횟수다. 잠깐 쉬거나 마우스를 옮기면 1부터 다시 센다
  const handleClick = (event: MouseEvent) => {
    if (event.detail === 1) {
      chevronClickCountRef.current = 0
    }
    onClick?.()
    if (isDoubleClick(event.detail - chevronClickCountRef.current)) {
      onActivate?.()
    }
  }

  // Enter는 폴더를 여닫고 파일을 연다. 스페이스는 한 번 누른 것과 같다
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      onActivate?.()
    }
    if (event.key === ' ') {
      // 스페이스를 누르면 목록이 아래로 스크롤되는 브라우저 기본 동작을 막는다
      event.preventDefault()
      onClick?.()
    }
  }

  // 화살표는 한 번 누를 때마다 여닫는다. 줄까지 올려 보내지 않아서 줄이 선택되지 않는다.
  // 화살표를 누르고 바로 옆의 이름을 누르면 브라우저가 2번째로 세므로, 여기까지의 횟수를 기억해 둔다
  const toggleByChevron = (event: MouseEvent) => {
    event.stopPropagation()
    chevronClickCountRef.current = event.detail
    onActivate?.()
  }

  return (
    // [React] tabIndex={0}: 버튼이 아닌 요소도 Tab 키로 옮겨 가고 키보드 입력을 받을 수 있게 한다
    <div
      role="treeitem"
      tabIndex={0}
      aria-expanded={isOpen}
      aria-selected={isSelected}
      className={isSelected ? styles.selectedRow : styles.row}
      style={{ paddingLeft: depth * INDENT_PX }}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onContextMenu={onContextMenu}
    >
      <span
        className={styles.chevron}
        onClick={isOpen === undefined ? undefined : toggleByChevron}
      >
        {isOpen !== undefined && (
          <IdeIcon name={isOpen ? 'chevronDown' : 'chevronRight'} />
        )}
      </span>
      <FileKindIcon kind={kind} />
      {children}
    </div>
  )
}

type NameInputRowProps = {
  depth: number
  kind: FileKind
  initialName: string
  onSubmit: (name: string) => void
  onCancel: () => void
}

function NameInputRow({
  depth,
  kind,
  initialName,
  onSubmit,
  onCancel,
}: NameInputRowProps) {
  return (
    <div className={styles.row} style={{ paddingLeft: depth * INDENT_PX }}>
      <span className={styles.chevron} />
      <FileKindIcon kind={kind} />
      <NameInput
        className={styles.nameInput}
        initialName={initialName}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </div>
  )
}
