import type { SettingItem } from './settingItems'
import styles from './SettingsPage.module.css'

// 설정 항목 목록(제목, 설명, 고르는 칸). VSCode 화면과 IntelliJ 화면의 설정 창이 같이 쓴다
export function SettingItemList({ items }: { items: SettingItem[] }) {
  return (
    <div className={styles.items}>
      {items.length === 0 && <p className={styles.empty}>No Settings Found</p>}
      {items.map((item) => (
        <div key={item.title} className={styles.item}>
          <h3 className={styles.title}>
            <span className={styles.section}>{item.sections.at(-1)}: </span>
            {item.title}
          </h3>
          <p className={styles.description}>{item.description}</p>
          {item.control}
        </div>
      ))}
    </div>
  )
}
