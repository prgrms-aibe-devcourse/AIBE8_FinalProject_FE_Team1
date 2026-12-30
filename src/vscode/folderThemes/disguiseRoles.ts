import { toBaseName } from './types.ts'

// 위장 코드의 "역할": 파일을 열었을 때 어떤 종류의 코드처럼 보일지.
// 예전에는 모든 뉴스 파일이 같은 지표 대시보드 코드라, ai와 security를 번갈아 열면 이름만 다른 같은 코드가 보여 티가 났다.
// 카테고리 이름에 어울리는 역할을 정해 두고, 테마(React, Spring …)마다 역할별 코드를 따로 만든다
export const DISGUISE_ROLES = [
  'assistant',
  'partnerTable',
  'apiKeyForm',
  'securitySettings',
  'onboarding',
  'notificationSettings',
  'feedList',
  'searchFilter',
  'metricsDashboard',
] as const
export type DisguiseRole = (typeof DISGUISE_ROLES)[number]

// 이름이 정해진 파일의 역할. 키는 파일 이름에서 확장자를 빼고 소문자로 바꾼 것 ('Ai.java' → 'ai', 'geek_news.py' → 'geeknews')
const ROLE_BY_FILE_NAME: Record<string, DisguiseRole> = {
  ai: 'assistant',
  bigtech: 'partnerTable',
  dev: 'apiKeyForm',
  security: 'securitySettings',
  startup: 'onboarding',
  etc: 'notificationSettings',
  geeknews: 'feedList',
  hackernews: 'feedList',
  subscribed: 'searchFilter',
  // 기술 블로그 회사. 이름의 글자로 고르면 서로 겹쳐서, 회사끼리 겹치지 않게 정해 둔다 (#313)
  toss: 'searchFilter',
  kakao: 'feedList',
  kakaopay: 'securitySettings',
  lycorp: 'metricsDashboard',
  banksalad: 'apiKeyForm',
  buzzvil: 'partnerTable',
  oliveyoung: 'notificationSettings',
  inflab: 'onboarding',
}

// 파일 경로로 역할을 고른다.
// 나중에 생길 회사와 카테고리는 이름을 미리 알 수 없으므로,
// 이름의 글자로 역할 하나를 고른다. 같은 이름이면 언제 열어도 같은 역할이 나온다
export function toDisguiseRole(filePath: string): DisguiseRole {
  const key = toBaseName(filePath).replace(/[-_]/g, '').toLowerCase()
  return ROLE_BY_FILE_NAME[key] ?? pickRoleByName(key)
}

function pickRoleByName(key: string): DisguiseRole {
  const charCodeSum = [...key].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0,
  )
  return DISGUISE_ROLES[charCodeSum % DISGUISE_ROLES.length]
}
