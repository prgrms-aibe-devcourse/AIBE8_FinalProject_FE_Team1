import { Fragment, useImperativeHandle, useState, type MouseEvent } from 'react'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { FileIcon, FolderIcon } from './FileIcon'
import { IconButton } from './IconButton'
import { NameInput } from './NameInput'
import {
  ROOT_PATH,
  type ExplorerNode,
  type ExplorerNodeKind,
} from './useExplorerTree'
import { useExplorerView } from './useExplorerView'
import type { WorkbenchState } from './useWorkbench'
import { WORKSPACE_NAME } from './workspaceFiles'
import styles from './ExplorerView.module.css'

// 메뉴 File → New File이 탐색기에 이름 입력칸을 띄우는 손잡이
export type ExplorerHandle = { startNewFile: () => void }

type ExplorerViewProps = {
  workbench: WorkbenchState
}

// 탐색기 아래쪽 구역. 펼치면 VSCode가 보여 줄 내용이 없을 때의 문장이 나온다
const EXTRA_SECTIONS = [
  {
    name: 'Outline',
    message: 'The active editor cannot provide outline information.',
  },
  {
    name: 'Timeline',
    message: 'The active editor cannot provide timeline information.',
  },
]
const INDENT_PX = 12
const ROW_PADDING_PX = 8

// VSCode 탐색기처럼 파일·폴더를 만들고, 이름을 바꾸고, 지운다
export function ExplorerView({ workbench }: ExplorerViewProps) {
  const { getChildren } = workbench.explorerTree
  const {
    isRootOpen,
    openFolderPaths,
    selectedPath,
    highlightedPath,
    clickNode,
    editing,
    startCreate,
    startRename,
    submitEditing,
    cancelEditing,
    contextMenu,
    openContextMenu,
    canChange,
    ...explorer
  } = useExplorerView(workbench)
  // 펼친 아래쪽 구역 이름 (Outline·Timeline)
  const [openSections, setOpenSections] = useState(new Set<string>())

  const toggleSection = (name: string) => {
    const nextSections = new Set(openSections)
    if (!nextSections.delete(name)) {
      nextSections.add(name)
    }
    setOpenSections(nextSections)
  }

  // [React] useImperativeHandle: useWorkbench의 메뉴 동작이 explorerHandleRef로 startNewFile을 부를 수 있게 한다
  useImperativeHandle(workbench.explorerHandleRef, () => ({
    startNewFile: () => startCreate('file', selectedPath),
  }))

  const toContextMenuItems = (
    targetPath: string | undefined,
  ): ContextMenuItem[] => [
    { label: 'New File...', onSelect: () => startCreate('file', targetPath) },
    {
      label: 'New Folder...',
      onSelect: () => startCreate('folder', targetPath),
    },
    'separator',
    { label: 'Copy Path', onSelect: () => explorer.copyPath(targetPath) },
    {
      label: 'Copy Relative Path',
      onSelect: () => explorer.copyRelativePath(targetPath),
    },
    'separator',
    {
      label: 'Rename...',
      isDisabled: !canChange(targetPath),
      onSelect: () => canChange(targetPath) && startRename(targetPath),
    },
    {
      label: 'Delete',
      isDisabled: !canChange(targetPath),
      onSelect: () =>
        canChange(targetPath) && workbench.deleteExplorerNode(targetPath),
    },
  ]

  const renderChildren = (parentPath: string, depth: number) => (
    <>
      {editing?.mode === 'create' && editing.parentPath === parentPath && (
        <NameInputRow
          depth={depth}
          kind={editing.kind}
          initialName=""
          onSubmit={submitEditing}
          onCancel={cancelEditing}
        />
      )}
      {getChildren(parentPath).map((node) => (
        <Fragment key={node.path}>
          {editing?.mode === 'rename' && editing.path === node.path ? (
            <NameInputRow
              depth={depth}
              kind={node.kind}
              initialName={node.name}
              onSubmit={submitEditing}
              onCancel={cancelEditing}
            />
          ) : (
            <TreeRow
              node={node}
              depth={depth}
              isOpen={openFolderPaths.has(node.path)}
              isSelected={node.path === highlightedPath}
              onClick={() => clickNode(node)}
              onContextMenu={(event) => openContextMenu(event, node.path)}
            />
          )}
          {node.kind === 'folder' &&
            openFolderPaths.has(node.path) &&
            renderChildren(node.path, depth + 1)}
        </Fragment>
      ))}
    </>
  )

  return (
    <div className={styles.explorerView}>
      <div
        className={styles.tree}
        onContextMenu={(event) => openContextMenu(event, undefined)}
      >
        <div className={styles.workspaceHeader}>
          <button
            type="button"
            className={styles.sectionHeader}
            onClick={explorer.toggleRoot}
          >
            <i
              className={`codicon codicon-chevron-${isRootOpen ? 'down' : 'right'}`}
            />
            {WORKSPACE_NAME}
          </button>
          <div className={styles.headerActions}>
            <IconButton
              icon="new-file"
              label="New File..."
              onClick={() => startCreate('file', selectedPath)}
            />
            <IconButton
              icon="new-folder"
              label="New Folder..."
              onClick={() => startCreate('folder', selectedPath)}
            />
            <IconButton
              icon="refresh"
              label="Refresh Explorer"
              onClick={workbench.reloadNewsFiles}
            />
            <IconButton
              icon="collapse-all"
              label="Collapse Folders in Explorer"
              onClick={explorer.collapseAllFolders}
            />
          </div>
        </div>

        {isRootOpen && renderChildren(ROOT_PATH, 0)}
      </div>

      {EXTRA_SECTIONS.map(({ name, message }) => (
        <div key={name}>
          <button
            type="button"
            className={styles.sectionHeader}
            onClick={() => toggleSection(name)}
          >
            <i
              className={`codicon codicon-chevron-${openSections.has(name) ? 'down' : 'right'}`}
            />
            {name}
          </button>
          {openSections.has(name) && (
            <p className={styles.sectionMessage}>{message}</p>
          )}
        </div>
      ))}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={toContextMenuItems(contextMenu.targetPath)}
          onClose={explorer.closeContextMenu}
        />
      )}
    </div>
  )
}

type TreeRowProps = {
  node: ExplorerNode
  depth: number
  isOpen: boolean
  isSelected: boolean
  onClick: () => void
  onContextMenu: (event: MouseEvent) => void
}

function TreeRow({
  node,
  depth,
  isOpen,
  isSelected,
  onClick,
  onContextMenu,
}: TreeRowProps) {
  return (
    <button
      type="button"
      className={isSelected ? styles.selectedRow : styles.row}
      style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      <NodeIcon kind={node.kind} name={node.name} isOpen={isOpen} />
      {node.name}
    </button>
  )
}

type NameInputRowProps = {
  depth: number
  kind: ExplorerNodeKind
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
    <div
      className={styles.inputRow}
      style={{ paddingLeft: ROW_PADDING_PX + depth * INDENT_PX }}
    >
      <NodeIcon kind={kind} name={initialName} isOpen={false} />
      <NameInput
        className={styles.nameInput}
        initialName={initialName}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    </div>
  )
}

function NodeIcon({
  kind,
  name,
  isOpen,
}: {
  kind: ExplorerNodeKind
  name: string
  isOpen: boolean
}) {
  // 폴더: 펼침 화살표 + (Material일 때만) 폴더 아이콘
  if (kind === 'folder') {
    return (
      <>
        <i className={`codicon codicon-chevron-${isOpen ? 'down' : 'right'}`} />
        <FolderIcon folderName={name} isOpen={isOpen} />
      </>
    )
  }
  return (
    <>
      <span className={styles.chevronSpace} />
      <FileIcon fileName={name} />
    </>
  )
}
