import { ReactFileIcon } from './icons/ReactFileIcon'
import { REACT_ICON, getFileType } from './fileTypes'
import { useMaterialIcons } from './useIconTheme'
import styles from './FileIcon.module.css'

type FileIconProps = {
  fileName: string
}

// 파일 이름 옆 아이콘. 탐색기·탭·검색·Command Palette가 같이 쓴다.
// 파일 아이콘 테마(#71)가 Material이면 Material 그림, 아니면 Seti 글자 아이콘을 그린다
export function FileIcon({ fileName }: FileIconProps) {
  const fileType = getFileType(fileName)
  // [React] useContext로 꺼낸 값: Material을 골랐고 이름표를 받았으면 아이콘 찾기 함수가 들어 있다
  const materialIcons = useMaterialIcons()
  const materialIconUrl = materialIcons?.fileIconUrl(
    fileName,
    fileType.languageId,
  )

  // [React] 조건부 렌더링: 조건에 맞는 모양 하나만 돌려준다 (Material 그림 → React 원자 → 글자 순서)
  if (materialIconUrl !== undefined) {
    return <MaterialIcon url={materialIconUrl} />
  }
  if (fileType.iconText === REACT_ICON) {
    return (
      <span className={styles.fileIcon}>
        <ReactFileIcon color={fileType.iconColor} />
      </span>
    )
  }
  return (
    <span className={styles.fileIcon} style={{ color: fileType.iconColor }}>
      {fileType.iconText}
    </span>
  )
}

type FolderIconProps = {
  folderName: string
  isOpen: boolean
}

// 탐색기 폴더 이름 옆 아이콘. Material일 때만 그린다 (Seti는 VSCode처럼 폴더에 아이콘이 없다).
// 이름에 맞는 아이콘이 없는 폴더(한글 폴더 등)는 기본 폴더 아이콘이 된다
export function FolderIcon({ folderName, isOpen }: FolderIconProps) {
  const materialIcons = useMaterialIcons()
  const materialIconUrl = materialIcons?.folderIconUrl(folderName, isOpen)
  if (materialIconUrl === undefined) {
    return null
  }
  return <MaterialIcon url={materialIconUrl} />
}

// Material 아이콘 SVG 하나. 장식용이라 alt를 비워 화면 읽기 프로그램이 건너뛰게 한다
function MaterialIcon({ url }: { url: string }) {
  return (
    <span className={styles.fileIcon}>
      <img className={styles.materialIcon} src={url} alt="" />
    </span>
  )
}
