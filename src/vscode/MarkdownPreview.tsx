import {
  parseInline,
  parseMarkdown,
  type InlinePart,
  type MarkdownBlock,
  type TreeRow,
} from './markdownBlocks'
import { FileIcon } from './FileIcon'
import { getNodeName } from './useExplorerTree'
import styles from './MarkdownPreview.module.css'

// 링크 주소가 이 표시로 시작하면 웹 페이지가 아니라 에디터에 파일을 연다. 예) [열기](open:src/news/ai.tsx)
export const OPEN_FILE_LINK_PREFIX = 'open:'

// [React] props: 부모(WelcomePage)가 넘겨주는 값
type MarkdownPreviewProps = {
  // 그릴 마크다운 글
  markdown: string
  // open: 링크를 누르면 부른다. 받은 경로의 파일이 에디터 탭으로 열린다
  onOpenFile: (path: string) => void
}

// VSCode 마크다운 미리보기(Markdown: Open Preview)처럼 .md 글을 제목·목록·표로 그린다 (#201).
// 도움말 탭(Welcome.md·Welcome-easy.md)이 쓴다
export function MarkdownPreview({
  markdown,
  onOpenFile,
}: MarkdownPreviewProps) {
  const blocks = parseMarkdown(markdown)
  return (
    <article className={styles.preview}>
      {/* [React] map: 블록 하나마다 제목·문단·표 같은 HTML 요소 하나를 그린다. key는 React가 블록을 구분하는 이름표 */}
      {blocks.map((block, index) => (
        <Block key={index} block={block} onOpenFile={onOpenFile} />
      ))}
    </article>
  )
}

type BlockProps = {
  block: MarkdownBlock
  onOpenFile: (path: string) => void
}

// 블록 종류에 맞는 HTML 요소를 고른다
function Block({ block, onOpenFile }: BlockProps) {
  // 한 줄 안의 굵게·코드·링크까지 그린다
  const inline = (text: string) => (
    <InlineText text={text} onOpenFile={onOpenFile} />
  )

  switch (block.kind) {
    case 'heading': {
      // [React] 태그 이름을 변수에 담으면 <HeadingTag>로 h1·h2·h3 중 하나를 그린다
      const HeadingTag = `h${block.level}` as const
      return <HeadingTag>{inline(block.text)}</HeadingTag>
    }
    case 'paragraph':
      return <p>{inline(block.text)}</p>
    case 'quote':
      return (
        <blockquote>
          {block.lines.map((line, index) => (
            <p key={index}>{inline(line)}</p>
          ))}
        </blockquote>
      )
    case 'list': {
      const ListTag = block.isOrdered ? 'ol' : 'ul'
      return (
        <ListTag>
          {block.items.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ListTag>
      )
    }
    case 'table':
      return (
        <table>
          <thead>
            <tr>
              {block.header.map((cell, index) => (
                <th key={index}>{inline(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{inline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )
    case 'tree':
      return (
        <div className={styles.tree}>
          <div className={styles.treeRoot}>{block.rootPath}</div>
          {block.rows.map((row, index) => (
            <TreeRowView key={index} row={row} onOpenFile={onOpenFile} />
          ))}
        </div>
      )
  }
}

type TreeRowViewProps = {
  row: TreeRow
  onOpenFile: (path: string) => void
}

// 폴더 구조 블록의 한 줄: 왼쪽은 아이콘 + 폴더·파일 이름, 오른쪽은 설명. Block의 'tree'가 줄마다 하나씩 그린다
function TreeRowView({ row, onOpenFile }: TreeRowViewProps) {
  const isFolder = row.name.endsWith('/')
  // 파일 줄의 이름은 링크([ai.tsx](open:...))다. 링크가 아닌 줄('… 외 6개')은 아이콘 없이 글자만 보인다
  const [firstPart] = parseInline(row.name)
  const fileName =
    firstPart.kind === 'link' ? getNodeName(firstPart.text) : undefined
  // 맨 위 폴더 줄은 배경색으로 묶음의 시작을 보여 준다
  const isTopFolder = isFolder && row.depth === 0

  return (
    <div className={isTopFolder ? styles.treeTopFolderRow : styles.treeRow}>
      <div className={isFolder ? styles.treeFolderName : styles.treeName}>
        {/* [React] Array.from으로 깊이만큼 칸을 만든다. 칸마다 탐색기처럼 세로 안내선을 하나 그린다 */}
        {Array.from({ length: row.depth }, (_, index) => (
          <span key={index} className={styles.treeIndent} />
        ))}
        {/* [React] 조건부 렌더링: 폴더면 폴더 아이콘, 파일이면 파일 아이콘, 둘 다 아니면 아무것도 안 그린다 */}
        {isFolder && <i className="codicon codicon-folder-opened" />}
        {fileName !== undefined && <FileIcon fileName={fileName} />}
        <span>
          <InlineText text={row.name} onOpenFile={onOpenFile} />
        </span>
      </div>
      <div className={styles.treeDescription}>
        <InlineText text={row.description} onOpenFile={onOpenFile} />
      </div>
    </div>
  )
}

type InlineTextProps = {
  text: string
  onOpenFile: (path: string) => void
}

function InlineText({ text, onOpenFile }: InlineTextProps) {
  return parseInline(text).map((part, index) => (
    <InlinePiece key={index} part={part} onOpenFile={onOpenFile} />
  ))
}

type InlinePieceProps = {
  part: InlinePart
  onOpenFile: (path: string) => void
}

function InlinePiece({ part, onOpenFile }: InlinePieceProps) {
  switch (part.kind) {
    case 'text':
      return part.text
    case 'bold':
      return <strong>{part.text}</strong>
    case 'code':
      return <code>{part.text}</code>
    case 'link':
      if (part.href.startsWith(OPEN_FILE_LINK_PREFIX)) {
        const path = part.href.slice(OPEN_FILE_LINK_PREFIX.length)
        return (
          // 누르면 → onOpenFile(경로) → 그 파일 탭이 열리고 에디터가 그 파일로 바뀐다
          <button
            type="button"
            className={styles.fileLink}
            onClick={() => onOpenFile(path)}
          >
            {part.text}
          </button>
        )
      }
      return (
        <a href={part.href} target="_blank" rel="noreferrer">
          {part.text}
        </a>
      )
  }
}
