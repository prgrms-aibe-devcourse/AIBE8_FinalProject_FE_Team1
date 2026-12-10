import { useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../api/client'
import type { Member } from '../api/member'
import styles from './SettingsPage.module.css'

// 마이페이지 목차. 구독 키워드(#78)·친구(#81)는 그 기능이 생기면 추가한다
type MyPageSection = 'Profile'

const SECTIONS: MyPageSection[] = ['Profile']

// 닉네임 길이 규칙 (백엔드 NicknameChangeRequest와 같다)
const MIN_NICKNAME_LENGTH = 2
const MAX_NICKNAME_LENGTH = 10

// [React] props: 부모(EditorArea)가 넘겨주는 값
type MyPageProps = {
  // 로그인한 내 정보. 비로그인이면 undefined (탭을 열어 둔 채 로그아웃한 경우)
  member: Member | undefined
  // 닉네임 바꾸기. 실패하면 에러를 던진다 (예: 일주일 안에 또 바꿈, 중복)
  onNicknameChange: (nickname: string) => Promise<void>
}

// VSCode Settings 탭과 같은 모양의 My Page 탭 (와이어프레임 P-13a). 왼쪽 목차, 오른쪽 항목 목록
// 설정 탭과 같은 CSS(SettingsPage.module.css)를 써서 두 탭이 똑같이 보인다
export function MyPage({ member, onNicknameChange }: MyPageProps) {
  // [React] useState: 고른 목차. 지금은 Profile 하나라 바뀌지 않지만 목차가 늘면 누를 때마다 바뀐다
  const [selectedSection, setSelectedSection] =
    useState<MyPageSection>('Profile')

  // [React] 조건부 렌더링: 로그인하지 않았으면 안내 문구만 그리고 끝낸다
  if (member === undefined) {
    return (
      <div className={styles.settingsPage}>
        <p className={styles.empty}>
          로그인하면 내 정보를 볼 수 있습니다. 왼쪽 아래 계정 아이콘에서
          로그인해 주세요.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.settingsPage}>
      <div className={styles.body}>
        <nav className={styles.toc}>
          {/* [React] 배열.map: 목차마다 버튼을 하나씩 만든다. 고른 목차는 굵게 보인다 */}
          {SECTIONS.map((section) => (
            <button
              key={section}
              type="button"
              className={
                section === selectedSection
                  ? `${styles.tocItem} ${styles.selected}`
                  : styles.tocItem
              }
              onClick={() => setSelectedSection(section)}
            >
              {section}
            </button>
          ))}
        </nav>
        <div className={styles.items}>
          <div className={styles.item}>
            <h3 className={styles.title}>
              <span className={styles.section}>Profile: </span>
              Email
            </h3>
            <p className={styles.description}>
              가입한 이메일과 가입 방식. 이메일은 바꿀 수 없습니다.
            </p>
            <p className={styles.value}>{member.email} (Email)</p>
          </div>
          <div className={styles.item}>
            <h3 className={styles.title}>
              <span className={styles.section}>Profile: </span>
              Nickname
            </h3>
            <p className={styles.description}>
              2~10자. 닉네임은 일주일에 한 번만 바꿀 수 있습니다.
            </p>
            {/* [React] key: 닉네임이 바뀌면(저장 성공) 입력칸을 새 닉네임으로 다시 만든다 */}
            <NicknameForm
              key={member.nickname}
              nickname={member.nickname}
              onNicknameChange={onNicknameChange}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

type NicknameFormProps = {
  nickname: string
  onNicknameChange: (nickname: string) => Promise<void>
}

// 닉네임 입력칸 + Save 버튼. 결과(저장됨 / 오류)는 입력칸 아래에 한 줄로 보여 준다
function NicknameForm({ nickname, onNicknameChange }: NicknameFormProps) {
  // [React] useState: 입력칸 글자(처음엔 지금 닉네임), 저장 중인지, 결과 문구
  const [draft, setDraft] = useState(nickname)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  const trimmedDraft = draft.trim()
  // 지금 닉네임과 같으면 Save 버튼을 막는다
  const isChanged = trimmedDraft !== nickname

  // Save 버튼(또는 Enter): 길이를 먼저 보고, 서버에 바꾸기를 요청한다.
  // 성공하면 부모가 내 정보를 바꾸고, key가 바뀌어 이 입력칸이 새 닉네임으로 다시 만들어진다
  const save = async () => {
    if (
      trimmedDraft.length < MIN_NICKNAME_LENGTH ||
      trimmedDraft.length > MAX_NICKNAME_LENGTH
    ) {
      setErrorMessage('닉네임은 2자 이상 10자 이하로 입력해 주세요.')
      return
    }
    setIsSaving(true)
    setErrorMessage(undefined)
    try {
      await onNicknameChange(trimmedDraft)
    } catch (error) {
      setErrorMessage(toNicknameErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    // [React] onSubmit: 입력칸에서 Enter를 눌러도 Save와 같이 동작한다. preventDefault로 페이지 새로고침을 막는다
    <form
      className={styles.inlineForm}
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <input
        className={styles.textInput}
        value={draft}
        disabled={isSaving}
        aria-label="Nickname"
        onChange={(event) => setDraft(event.target.value)}
      />
      <button
        type="submit"
        className={styles.button}
        disabled={!isChanged || isSaving}
      >
        Save
      </button>
      {/* [React] 조건 && 요소: 오류가 있을 때만 빨간 글자를 그린다 */}
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  )
}

// 닉네임 바꾸기 실패 문구. 일주일 안에 또 바꾸면 서버가 다시 바꿀 수 있는 시각(changeableAt)을 같이 주므로 덧붙인다.
// 예) "닉네임은 일주일에 한 번만 바꿀 수 있습니다. (2026-12-17 09:42부터 가능)"
function toNicknameErrorMessage(error: unknown): string {
  const changeableAt = toErrorResponse(error)?.errors?.changeableAt
  if (changeableAt === undefined) {
    return toErrorMessage(error)
  }
  // '2026-12-17T09:42:40' → '2026-12-17 09:42' (초는 뺀다)
  const readableTime = changeableAt.replace('T', ' ').slice(0, 16)
  return `${toErrorMessage(error)} (${readableTime}부터 가능)`
}
