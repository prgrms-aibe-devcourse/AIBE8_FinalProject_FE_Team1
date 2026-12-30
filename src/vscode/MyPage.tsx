import { useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../api/client'
import { SIGN_IN_METHOD_LABELS, type Member } from '../api/member'
import { FriendsSection } from './FriendsSection'
import { PasswordChangeDialog } from './PasswordChangeDialog'
import { WithdrawDialog } from './WithdrawDialog'
import styles from './SettingsPage.module.css'

// 마이페이지 목차 (와이어프레임 P-13). 구독 키워드(#78)는 그 기능이 생기면 추가한다
// - Profile: 내 정보 (이메일, 닉네임)
// - Friends: 친구·차단 (#243)
// - Account: 계정 (비밀번호 변경, 회원 탈퇴)
export type MyPageSection = 'Profile' | 'Friends' | 'Account'

const SECTIONS: MyPageSection[] = ['Profile', 'Friends', 'Account']

// 닉네임 길이 규칙 (백엔드 NicknameChangeRequest와 같다)
const MIN_NICKNAME_LENGTH = 2
const MAX_NICKNAME_LENGTH = 10

// [React] props: 부모(Workbench)가 넘겨주는 값
type MyPageProps = {
  // 로그인한 내 정보. 비로그인이면 undefined (마이페이지를 열어 둔 채 로그인이 풀린 경우)
  member: Member | undefined
  // 처음 보여 줄 목차 (톱니바퀴 메뉴 Friends → Friends)
  initialSection: MyPageSection
  // 닉네임 바꾸기. 실패하면 에러를 던진다 (예: 일주일 안에 또 바꿈, 중복)
  onNicknameChange: (nickname: string) => Promise<void>
  // 비밀번호 바꾸기. 성공하면 로그아웃되고 마이페이지가 닫힌다. 실패하면 에러를 던진다
  onPasswordChange: (
    email: string,
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>
  // 회원 탈퇴. 실패하면 에러를 던진다 (예: 비밀번호가 틀림). 구글 회원은 password 없이 부른다
  onWithdraw: (password?: string) => Promise<void>
}

// 마이페이지 (와이어프레임 P-13a). 설정과 같이 모달(ModalEditor) 안에 뜬다 (#134). 왼쪽 목차, 오른쪽 항목 목록
// 설정과 같은 CSS(SettingsPage.module.css)를 써서 두 화면이 똑같이 보인다
export function MyPage({
  member,
  initialSection,
  onNicknameChange,
  onPasswordChange,
  onWithdraw,
}: MyPageProps) {
  // [React] useState: 고른 목차. 목차를 누를 때마다 바뀌고 오른쪽 항목이 그 목차 것으로 바뀐다
  const [selectedSection, setSelectedSection] = useState(initialSection)
  // 비밀번호 변경 창이 열려 있는지 (Change Password를 누르면 true)
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)
  // 회원 탈퇴 확인 창이 열려 있는지 (Delete Account를 누르면 true)
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false)

  // 탈퇴 성공하면 확인 창 상태도 닫는다. 안 닫으면 마이페이지는 화면에 남아 있어서(안내 문구로만 바뀜)
  // 다시 로그인했을 때 확인 창이 또 열린다
  const withdraw = async (password?: string) => {
    await onWithdraw(password)
    setIsWithdrawDialogOpen(false)
  }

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
          {/* [React] 조건 && <>...</>: 고른 목차가 Profile일 때만 이메일·닉네임 항목을 그린다 */}
          {selectedSection === 'Profile' && (
            <>
              <div className={styles.item}>
                <h3 className={styles.title}>
                  <span className={styles.section}>Profile: </span>
                  Email
                </h3>
                <p className={styles.description}>
                  가입한 이메일과 가입 방식. 이메일은 바꿀 수 없습니다.
                </p>
                <p className={styles.value}>
                  {member.email} ({SIGN_IN_METHOD_LABELS[member.signInMethod]})
                </p>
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
            </>
          )}
          {/* 고른 목차가 Friends일 때만 친구 항목을 그린다. 그려질 때마다 친구 목록을 새로 받는다 */}
          {selectedSection === 'Friends' && (
            <FriendsSection myFriendCode={member.friendCode} />
          )}
          {/* 구글 회원은 비밀번호가 없으므로 이메일 회원에게만 비밀번호 변경 항목을 그린다 */}
          {selectedSection === 'Account' && member.signInMethod === 'EMAIL' && (
            <div className={styles.item}>
              <h3 className={styles.title}>
                <span className={styles.section}>Account: </span>
                Change Password
              </h3>
              <p className={styles.description}>
                비밀번호 변경. 바꾸면 모든 기기에서 로그아웃됩니다.
              </p>
              <button
                type="button"
                className={styles.button}
                onClick={() => setIsPasswordDialogOpen(true)}
              >
                Change Password
              </button>
            </div>
          )}
          {/* 고른 목차가 Account일 때만 회원 탈퇴 항목을 그린다 */}
          {selectedSection === 'Account' && (
            <div className={styles.item}>
              <h3 className={styles.title}>
                <span className={styles.section}>Account: </span>
                Delete Account
              </h3>
              <p className={styles.description}>
                회원 탈퇴. 2주 안에 다시 로그인하면 복구할 수 있습니다.
              </p>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => setIsWithdrawDialogOpen(true)}
              >
                Delete Account
              </button>
            </div>
          )}
        </div>
      </div>
      {/* [React] 비밀번호 변경 창이 열려 있을 때만 그린다. 성공하면 마이페이지와 함께 사라진다 */}
      {isPasswordDialogOpen && (
        <PasswordChangeDialog
          onPasswordChange={(currentPassword, newPassword) =>
            onPasswordChange(member.email, currentPassword, newPassword)
          }
          onClose={() => setIsPasswordDialogOpen(false)}
        />
      )}
      {/* [React] 확인 창이 열려 있을 때만 그린다. 탈퇴에 성공하면 비로그인 상태가 되어
          마이페이지는 위의 '로그인하면...' 안내로 바뀐다 */}
      {isWithdrawDialogOpen && (
        <WithdrawDialog
          onWithdraw={withdraw}
          // 구글 회원은 비밀번호가 없어서 확인 창에 비밀번호 칸을 두지 않는다
          requiresPassword={member.signInMethod === 'EMAIL'}
          onClose={() => setIsWithdrawDialogOpen(false)}
        />
      )}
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
