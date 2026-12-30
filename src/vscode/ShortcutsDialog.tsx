import { Dialog } from './Dialog'
import type { IdeMode } from './ideMode'
import { SHORTCUTS } from './shortcuts'
import { useShortcutFormatter } from './usePlatform'
import styles from './ShortcutsDialog.module.css'

type ShortcutsDialogProps = {
  // 지금 화면. 화면마다 단축키 목록이 다르다
  ideMode: IdeMode
  onClose: () => void
}

// 단축키 안내 창. 메뉴 Help → Keyboard Shortcuts Reference와 Codex 톱니바퀴 메뉴에서 연다 (UI-11)
export function ShortcutsDialog({ ideMode, onClose }: ShortcutsDialogProps) {
  // [React] 직접 만든 훅: 단축키를 지금 화면의 OS 모양(⌘B 또는 Ctrl+B)으로 바꾸는 함수를 받는다
  const shortcut = useShortcutFormatter()
  return (
    <Dialog
      icon="info"
      title="Keyboard Shortcuts"
      buttons={[{ label: '닫기', isPrimary: true, onClick: onClose }]}
      onClose={onClose}
    >
      <table className={styles.table}>
        <tbody>
          {/* [React] 배열.map: 단축키마다 표의 줄을 하나씩 만든다 */}
          {SHORTCUTS[ideMode].map(({ keys, action, isImportant }) => (
            <tr key={keys}>
              <td>{isImportant ? <b>{action}</b> : action}</td>
              <td>
                <kbd className={styles.keys}>{shortcut(keys)}</kbd>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Dialog>
  )
}
