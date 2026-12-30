// 마이페이지 목차 (와이어프레임 P-13). 구독 키워드(#78)는 그 기능이 생기면 추가한다
// - Profile: 내 정보 (이메일, 닉네임)
// - Friends: 친구·차단 (#243)
// - Account: 계정 (비밀번호 변경, 회원 탈퇴)
export type MyPageSection = 'Profile' | 'Friends' | 'Account'

export const MY_PAGE_SECTIONS: MyPageSection[] = [
  'Profile',
  'Friends',
  'Account',
]
