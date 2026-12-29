import { useState } from 'react'
import styles from './SettingsPage.module.css'

// Font Size로 고를 수 있는 범위 (VSCode는 6~100이지만 화면이 깨지지 않는 범위로 줄였다)
export const MIN_FONT_SIZE = 10
export const MAX_FONT_SIZE = 30

type FontSizeInputProps = {
  fontSize: number
  onFontSizeChange: (fontSize: number) => void
}

// 입력하는 도중(예: 22를 치려고 2만 친 상태)에는 범위를 벗어날 수 있어서, 입력칸 글자는 따로 기억한다.
// 범위 안의 숫자가 되면 바로 적용하고, 입력칸을 벗어날 때 범위 밖이면 적용된 값으로 되돌린다
export function FontSizeInput({
  fontSize,
  onFontSizeChange,
}: FontSizeInputProps) {
  const [draft, setDraft] = useState(String(fontSize))

  return (
    <input
      type="number"
      className={styles.numberInput}
      min={MIN_FONT_SIZE}
      max={MAX_FONT_SIZE}
      value={draft}
      onChange={(event) => {
        setDraft(event.target.value)
        const nextFontSize = Number(event.target.value)
        if (nextFontSize >= MIN_FONT_SIZE && nextFontSize <= MAX_FONT_SIZE) {
          onFontSizeChange(nextFontSize)
        }
      }}
      onBlur={() => setDraft(String(fontSize))}
    />
  )
}
