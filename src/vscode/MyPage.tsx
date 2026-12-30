import { useState } from 'react'
import type { Member } from '../api/member'
import { MyPageContent } from './MyPageContent'
import { MY_PAGE_SECTIONS, type MyPageSection } from './myPageSections'
import styles from './SettingsPage.module.css'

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
          {MY_PAGE_SECTIONS.map((section) => (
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
        <MyPageContent
          member={member}
          section={selectedSection}
          onNicknameChange={onNicknameChange}
          onPasswordChange={onPasswordChange}
          onWithdraw={onWithdraw}
        />
      </div>
    </div>
  )
}
