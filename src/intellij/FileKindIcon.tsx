import { FILE_KIND_ICONS, type FileKind } from './fileKinds'
import { IdeIcon } from './IdeIcon'
import styles from './FileKindIcon.module.css'

// [React] props: kind는 그릴 파일 종류. projectTree.ts가 파일 이름으로 정한다
export function FileKindIcon({ kind }: { kind: FileKind }) {
  return (
    <span className={styles.icon}>
      <IdeIcon name={FILE_KIND_ICONS[kind]} />
      {/* [React] 실행할 수 있는 클래스일 때만 오른쪽 위에 초록 세모를 겹쳐 그린다 */}
      {kind === 'runnableClass' && <IdeIcon name="runnableMark" />}
    </span>
  )
}
