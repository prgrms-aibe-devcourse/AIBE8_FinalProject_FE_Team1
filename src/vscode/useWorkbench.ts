import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { IDE_MODES, type IdeMode } from './ideMode'
import { detectPlatform, PLATFORMS } from './platform'
import type { MyPageSection } from './myPageSections'
import type { SettingSection } from './settingItems'
import { COLOR_THEMES, DEFAULT_COLOR_THEME } from './colorThemes'
import {
  DEFAULT_ICON_THEME,
  ICON_THEMES,
  useLoadedMaterialIcons,
} from './useIconTheme'
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from './FontSizeInput'
import type { AppMenuActions } from './appMenus'
import type { ExplorerHandle } from './ExplorerView'
import type { GameWindowState } from './GameWindow'
import type { PanelHandle } from './Panel'
import type { AgentTab } from './agentTabs'
import { useDirtyFiles } from './useDirtyFiles'
import {
  EASY_WELCOME_TAB_ID,
  toWebTabId,
  useEditorTabs,
  WELCOME_TAB_ID,
} from './useEditorTabs'
import { useExplorerTree, type ExplorerNodeKind } from './useExplorerTree'
import { useNewsCategories } from '../domains/news/useNewsCategories'
import { useSubscribedNews } from '../domains/news/useSubscribedNews'
import { useKeywordFile } from '../domains/news/useKeywordFile'
import { useNotification } from './useNotification'
import { countUnreadMessages } from '../domains/chat/chatPartners'
import { useChatRooms } from '../domains/chat/useChatRooms'
import { useUnreadChatCount } from '../domains/chat/useUnreadChatCount'
import { useAuth } from '../domains/member/useAuth'
import { useSignInFlow } from '../domains/member/useSignInFlow'
import { SIGN_IN_METHOD_LABELS } from '../api/member'
import { useSignUpFlow } from '../domains/member/useSignUpFlow'
import { useTechBlog } from '../domains/blog/useTechBlog'
import { useTechFeed } from '../domains/techfeed/useTechFeed'
import { useTechFeedSubscription } from '../domains/techfeed/useTechFeedSubscription'
import {
  resetOmokBattle,
  startOmokConnection,
} from '../domains/game/omokBattleStore'
import { resetForgeSession } from '../domains/game/forge/forgeSession'
import {
  PRIVACY_POLICY_TAB_ID,
  TERMS_OF_SERVICE_TAB_ID,
} from '../domains/policy/policyDocuments'
import {
  useResizableRatioHeight,
  useResizableSize,
  type RatioHeightLimits,
  type SizeLimits,
} from './useResizableSize'
import { REVEAL_MODES, useRevealKey, type RevealMode } from './useRevealKey'
import { useDisguiseEdits } from './useDisguiseEdits'
import {
  isBoolean,
  isNumber,
  isOneOf,
  useStoredState,
} from '../shared/useStoredState'
import { useWorkbenchLayout, type SideBarView } from './useWorkbenchLayout'
import type { CursorPosition, EditorHandle, SearchReveal } from './NewsEditor'
import {
  disposeOldKeywordModels,
  moveFileContents,
  restoreFileContent,
} from './editorModels'
import type { TerminalFileSystem } from './fileCommands'
import {
  toNewsFileContentByPath,
  type NewsFileSources,
} from './newsFileContent'
import {
  createPathMover,
  DEFAULT_FOLDER_STRUCTURE_THEME,
  FOLDER_STRUCTURE_THEMES,
  WORKSPACE_LAYOUTS,
  type FolderStructureTheme,
} from './workspaceLayout'
import {
  EMPTY_JOB_FILTER,
  type JobFilter,
} from '../domains/job/jobPostingFilter'
import type { NewsLineMatch } from '../domains/news/searchNews'
import { findWelcomeGuide } from './welcomeGuide'

const START_CURSOR_POSITION: CursorPosition = { lineNumber: 1, column: 1 }
// 에디터 처음 글자 크기 (설정 탭 Font Size)
const DEFAULT_FONT_SIZE = 16
const INTELLIJ_DEFAULT_FOLDER_STRUCTURE_THEME: FolderStructureTheme = 'spring'

// 저장된 글자 크기가 설정 탭에서 고를 수 있는 범위인지
function isFontSize(value: unknown): value is number {
  return isNumber(value) && value >= MIN_FONT_SIZE && value <= MAX_FONT_SIZE
}

// 경계선을 끌어 바꿀 수 있는 패널 크기(px). 처음 크기는 VSCode 기본 화면과 비슷하게 맞췄다
const SIDE_BAR_WIDTH: SizeLimits = {
  storageKey: 'sideBarWidth',
  initial: 300,
  min: 170,
  max: 600,
}
const PANEL_HEIGHT: SizeLimits = {
  storageKey: 'panelHeight',
  initial: 240,
  min: 100,
  max: 600,
}
// IntelliJ 화면의 아래쪽 창 높이. 진짜 IntelliJ처럼 창 높이의 33%로 시작하고, VSCode 화면과 따로 기억한다
const INTELLIJ_PANEL_HEIGHT: RatioHeightLimits = {
  storageKey: 'intellijPanelHeight',
  initialRatio: 0.33,
  min: PANEL_HEIGHT.min,
  max: PANEL_HEIGHT.max,
}
const SECONDARY_SIDE_BAR_WIDTH: SizeLimits = {
  storageKey: 'secondarySideBarWidth',
  initial: 380,
  // 가장 좁을 때 위쪽 줄에 Codex·Claude Code 탭과 닫기 버튼이 다 들어가는 너비 (#144)
  min: 250,
  max: 700,
}

// 화면 전체의 상태와 동작을 모은 훅: 탭, 탐색기, 뉴스, 구독, 로그인, 설정, 모달, 알림.
// App이 한 번 부르고 결과를 화면 컴포넌트(Workbench)에 넘긴다. 화면을 그리는 코드는 두지 않는다
// [React] 훅: 이름이 use로 시작하는 함수. 안에서 부른 useState들의 값은 이 훅을 부른 컴포넌트(App)가 기억한다
export function useWorkbench() {
  // 어느 화면으로 볼지. App이 이 값을 보고 VSCode 화면이나 IntelliJ 화면을 그린다.
  // 설정에서 고르고, 브라우저에 저장한다
  const [ideMode, setIdeMode] = useStoredState<IdeMode>(
    'ideMode',
    'vscode',
    isOneOf(IDE_MODES),
  )
  const news = useNewsCategories()
  const techBlog = useTechBlog()
  const techFeed = useTechFeed()
  const layout = useWorkbenchLayout()
  const editorTabs = useEditorTabs()
  // 폴더 구조 테마 (#70). 설정 모달 Appearance에서 고르고, 브라우저에 저장한다
  const [storedFolderStructureTheme, setStoredFolderStructureTheme] =
    useStoredState(
      'folderStructureTheme',
      DEFAULT_FOLDER_STRUCTURE_THEME,
      isOneOf(FOLDER_STRUCTURE_THEMES),
    )
  // 폴더 구조 테마를 직접 고른 적이 있는지. 저장된 값이 기본값이면 골라서 그런 건지 알 수 없어서 따로 기억한다
  const [hasPickedFolderStructureTheme, setHasPickedFolderStructureTheme] =
    useStoredState('hasPickedFolderStructureTheme', false, isBoolean)
  const isFolderStructureThemeUntouched =
    !hasPickedFolderStructureTheme &&
    storedFolderStructureTheme === DEFAULT_FOLDER_STRUCTURE_THEME
  // IntelliJ 화면은 고른 적이 없으면 Spring으로 보여 준다. 저장된 값은 그대로라 VSCode 화면은 바뀌지 않는다
  const toFolderStructureTheme = (mode: IdeMode) =>
    mode === 'intellij' && isFolderStructureThemeUntouched
      ? INTELLIJ_DEFAULT_FOLDER_STRUCTURE_THEME
      : storedFolderStructureTheme
  const folderStructureTheme = toFolderStructureTheme(ideMode)
  const workspaceLayout = WORKSPACE_LAYOUTS[folderStructureTheme]
  const explorerTree = useExplorerTree(
    news.categories,
    techBlog.companies,
    workspaceLayout,
  )
  const dirtyFiles = useDirtyFiles()
  // 로그인 상태(비로그인 / 로그인 + 내 정보)와 로그인·로그아웃 함수
  const auth = useAuth()
  // 로그인한 내 정보. 비로그인(또는 확인 중)이면 undefined
  const member =
    auth.authState.status === 'signedIn' ? auth.authState.member : undefined
  const memberId = member?.id
  // [React] useEffect + [memberId]: 로그인한 회원이 바뀔 때마다(로그아웃·다른 계정 로그인·탈퇴) 오목 대전 연결을 닫고 판을 비운다.
  // 서버는 접속할 때만 회원을 확인해서, 그대로 두면 다음 사람이 이전 회원으로 두게 된다 (#172).
  // 로그인했으면 바로 다시 연결해서, 오목 화면을 열지 않아도 친구의 초대를 받는다 (#248).
  // 대장간도 이때 내 정보·무기고를 다시 받는다 (#207).
  // 도메인끼리는 서로 import하지 않아서(member → game) 둘을 함께 쓰는 이 훅이 이어 준다
  useEffect(() => {
    resetOmokBattle()
    resetForgeSession()
    if (memberId !== undefined) {
      void startOmokConnection()
    }
  }, [memberId])
  // 구독한 키워드 기사 (KEYWORD-05). 로그인했을 때만 불러오고, 로그인, 로그아웃할 때마다 다시 불러온다
  const subscription = useSubscribedNews(auth.authState.status === 'signedIn')
  // 로그인 선택창 (화면 위쪽 Quick Pick). step이 있을 때만 화면에 보인다
  const signInFlow = useSignInFlow({
    signIn: auth.signIn,
    restoreAccount: auth.restoreAccount,
    onSignUp: () => signUpFlow.open(),
  })
  // 오른쪽 아래 알림 창 (#177). 키워드 구독이 실패한 이유나 줄을 지워 해제한 결과를 몇 초 동안 보여 준다
  const notification = useNotification()
  // 키워드 파일의 키워드 목록과 브레이크포인트 구독 (KEYWORD-04, #177).
  // 비로그인으로 누르면 로그인 선택창, 구독이 바뀌면 구독한 키워드 기사 파일을 첫 페이지부터 다시 불러온다
  const keywordFile = useKeywordFile({
    isSignedIn: auth.authState.status === 'signedIn',
    onSignInRequired: () => signInFlow.open(),
    onSubscriptionChanged: () => void subscription.reload(),
    onNotify: notification.show,
  })
  // 테크 피드 키워드 구독 (techfeed/subscription 폴더). 뉴스 키워드 구독과 따로 센다.
  // 뉴스처럼 비로그인으로 누르면 로그인 선택창을 열고, 실패하면 같은 알림 창에 띄운다
  const techFeedSubscription = useTechFeedSubscription({
    isSignedIn: auth.authState.status === 'signedIn',
    onSignInRequired: () => signInFlow.open(),
    onNotify: notification.show,
  })
  // [React] useState: 고친 키워드 파일을 떠난 횟수
  const [keywordLeaveCount, setKeywordLeaveCount] = useState(0)
  // 키워드 파일을 떠나거나 로그아웃하면 달라지는 값. 달라지면 에디터가 키워드 파일을 새로 만든다
  const keywordModelVersion = `${keywordFile.signOutCount}-${keywordLeaveCount}`
  // [React] useRef: 바로 앞에 보고 있던 화면. 지금과 다르면 그 파일을 떠난 것이다.
  // 로그인 창, 설정 창, 알림은 이 값들을 바꾸지 않아서 떠난 것으로 보지 않는다
  const viewedRef = useRef({
    tabId: editorTabs.activeTabId,
    ideMode,
    folderStructureTheme,
  })
  // [React] useEffect + [보던 화면, 구독]: 탭, 모드, 폴더 구조 테마가 바뀌면 떠난 파일의 구독을 글에 맞춘다
  useEffect(() => {
    const left = viewedRef.current
    if (
      left.tabId === editorTabs.activeTabId &&
      left.ideMode === ideMode &&
      left.folderStructureTheme === folderStructureTheme
    ) {
      return
    }
    viewedRef.current = {
      tabId: editorTabs.activeTabId,
      ideMode,
      folderStructureTheme,
    }
    if (left.tabId === undefined) {
      return
    }
    const hasLeftNews = keywordFile.leaveFile(left.tabId)
    const hasLeftTechFeed = techFeedSubscription.leaveFile(left.tabId)
    if (hasLeftNews || hasLeftTechFeed) {
      setKeywordLeaveCount((count) => count + 1)
    }
  }, [
    editorTabs.activeTabId,
    ideMode,
    folderStructureTheme,
    keywordFile,
    techFeedSubscription,
  ])

  // [React] useEffect + [keywordModelVersion]: 키워드 파일을 새로 만들 때마다 실행돼 옛 파일을 지운다.
  // 안쪽 컴포넌트(에디터)의 effect가 먼저 실행되므로, 이때 에디터는 이미 새 파일을 보고 있다
  useEffect(
    () => disposeOldKeywordModels(keywordModelVersion),
    [keywordModelVersion],
  )
  // 뉴스처럼 보는 파일의 내용을 만들 재료. 에디터와 터미널이 같이 쓴다
  const newsFileSources: NewsFileSources = {
    newsCategories: news.categories,
    subscribedNews: subscription.subscribedNews,
    keywordGroups: keywordFile.keywordGroups,
    customWords: keywordFile.customWords,
    techBlogCompanies: techBlog.companies,
    geekNews: techFeed.geekNews,
    hackerNews: techFeed.hackerNews,
    techFeedSubscription: {
      keywordGroups: techFeedSubscription.keywordGroups,
      customWords: techFeedSubscription.customWords,
      subscribedBlocks: techFeedSubscription.subscribedBlocks,
    },
  }
  // 회원가입 선택창. 가입이 끝나면 로그인 선택창(비밀번호 단계)으로 넘긴다
  const signUpFlow = useSignUpFlow({
    onOpenTermsOfService: () => editorTabs.openTab(TERMS_OF_SERVICE_TAB_ID),
    onOpenPrivacyPolicy: () => editorTabs.openTab(PRIVACY_POLICY_TAB_ID),
    onSignedUp: (email) => signInFlow.openAfterSignUp(email),
  })
  const [cursorPosition, setCursorPosition] = useState(START_CURSOR_POSITION)
  const [agentTab, setAgentTab] = useState<AgentTab>('codex')
  // Codex 탭을 보고 있지 않을 때 온 채팅 메시지 개수
  const unreadChatCount = useUnreadChatCount(
    layout.isSecondarySideBarVisible && agentTab === 'codex',
  )
  // 1:1 대화방 목록. AI agent 창을 닫아도 배지를 그려야 해서 창 밖인 여기서 받는다 (#348)
  const chatRooms = useChatRooms(
    memberId,
    layout.isSecondarySideBarVisible && agentTab === 'claude-code',
  )
  const unreadFriendChatCount = countUnreadMessages(chatRooms.rooms)
  const [searchReveal, setSearchReveal] = useState<SearchReveal>()
  // 채용공고 필터 (#229). 여기서 들고 있어서 다른 채용공고 파일(다른 직무)로 가도 고른 칩이 남는다
  const [jobFilter, setJobFilter] = useState<JobFilter>(EMPTY_JOB_FILTER)
  // 사이드바 Search 검색어. 다른 사이드바 화면으로 바꿨다 돌아와도 남아 있다
  const [searchViewInput, setSearchViewInput] = useState('')
  // 접속한 OS(Mac / Windows). 화면 모양과 단축키 표기가 이 값을 따른다.
  // [React] useState(함수): 함수를 넘기면 처음 그릴 때 한 번만 실행해 처음 값을 정한다
  // 설정 탭의 Title Bar Style에서 바꿀 수 있다
  // 설정은 새로고침해도 남도록 브라우저에 저장한다 (useStoredState.ts)
  const [platform, setPlatform] = useStoredState(
    'platform',
    detectPlatform,
    isOneOf(PLATFORMS),
  )
  // 에디터 글자 크기. 설정 탭의 Font Size에서 바꾼다
  // 색 테마. <html data-color-theme>로 화면 색(theme.css)을 바꾸고, 에디터·터미널에도 넘긴다
  const [colorTheme, setColorTheme] = useStoredState(
    'colorTheme',
    DEFAULT_COLOR_THEME,
    isOneOf(COLOR_THEMES),
  )
  // 파일 아이콘 테마 (#71). Material이면 이름표를 받아 아이콘 찾기 함수를 화면 전체에 나눠 준다
  const [iconTheme, setIconTheme] = useStoredState(
    'iconTheme',
    DEFAULT_ICON_THEME,
    isOneOf(ICON_THEMES),
  )
  const materialIcons = useLoadedMaterialIcons(iconTheme)
  const [fontSize, setFontSize] = useStoredState(
    'fontSize',
    DEFAULT_FONT_SIZE,
    isFontSize,
  )
  // 서비스 소개 창(메뉴 Run, Help → About)이 열려 있는지
  const [isServiceIntroOpen, setIsServiceIntroOpen] = useState(false)
  // 단축키 안내 창과 문의하기 창이 열려 있는지 (Help 메뉴)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isContactOpen, setIsContactOpen] = useState(false)
  // 지금 보고 있는 탭이 뉴스 파일(카테고리 파일·구독한 키워드 기사 파일·기술 블로그 파일·테크 피드 파일)인지. 이때만 Alt+X로 내용을 볼 수 있다
  const isNewsFileActive =
    editorTabs.activeTabId !== undefined &&
    (workspaceLayout.isTechFile(editorTabs.activeTabId, techBlog.companies) ||
      editorTabs.activeTabId === workspaceLayout.subscribedNewsFilePath ||
      workspaceLayout.findNewsCategory(
        news.categories,
        editorTabs.activeTabId,
      ) !== undefined)
  // Alt+X 모드: 누르고 있기(hold, 기본) / 켜고 끄기(toggle, 보스키). 상태바에서 바꾼다
  const [revealMode, setRevealMode] = useStoredState<RevealMode>(
    'revealMode',
    'hold',
    isOneOf(REVEAL_MODES),
  )
  // 지금 뉴스 파일에서 위장 코드 대신 뉴스를 보여줘야 하면 true (useRevealKey.ts)
  const isNewsRevealed = useRevealKey(isNewsFileActive, revealMode)
  // 사용자가 고친 위장 코드 (메모리에만 둔다, useDisguiseEdits.ts)
  const disguiseEdits = useDisguiseEdits()
  // 사이드바 너비, 터미널 높이, AI agent 창 너비. 경계선(Sash)을 끌면 바뀐다
  const sideBarWidth = useResizableSize(SIDE_BAR_WIDTH)
  const vscodePanelHeight = useResizableSize(PANEL_HEIGHT)
  const intellijPanelHeight = useResizableRatioHeight(INTELLIJ_PANEL_HEIGHT)
  const panelHeight =
    ideMode === 'intellij' ? intellijPanelHeight : vscodePanelHeight
  const secondarySideBarWidth = useResizableSize(SECONDARY_SIDE_BAR_WIDTH)

  // 지금 열린 모달 (#134). 설정·마이페이지는 에디터 탭이 아니라 화면 위에 뜨는 모달로 연다
  // - settings: section은 처음 보여 줄 목차 (톱니바퀴 메뉴 Themes → Appearance)
  // - myPage: 마이페이지
  // - plugins: 게임 목록. IntelliJ 화면의 Settings 창에만 있다 (VSCode 화면은 사이드바 Extensions)
  // undefined면 모달이 닫혀 있다. 한 번에 하나만 열린다
  const [openModal, setOpenModal] = useState<
    | { kind: 'settings'; section: SettingSection }
    | { kind: 'myPage'; section: MyPageSection }
    | { kind: 'plugins'; section: 'Plugins' }
  >()
  const openSettings = (section: SettingSection = 'Commonly Used') => {
    setOpenModal({ kind: 'settings', section })
  }
  const openPlugins = () =>
    setOpenModal({ kind: 'plugins', section: 'Plugins' })
  const closeModal = () => setOpenModal(undefined)
  // 마이페이지에서 비밀번호 바꾸기. 성공하면 마이페이지를 닫고 새 비밀번호로 로그인하는 선택창을 연다.
  // 실패하면 에러가 그대로 던져져 비밀번호 변경 창에 메시지가 보인다
  const changePassword = async (
    email: string,
    currentPassword: string,
    newPassword: string,
  ) => {
    await auth.changePassword(currentPassword, newPassword)
    closeModal()
    signInFlow.openAfterPasswordChange(email)
  }

  // 메뉴가 에디터·터미널 패널·탐색기에 일을 시키는 손잡이. 화면에 없으면 비어 있다
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는 상자. 각 컴포넌트가 화면에 나타나면 손잡이를 여기에 넣는다
  const editorHandleRef = useRef<EditorHandle>(undefined)
  const panelHandleRef = useRef<PanelHandle>(null)
  const explorerHandleRef = useRef<ExplorerHandle>(null)
  // 터미널을 크게 키웠을 때 보고 있던 탭. 다른 탭을 열면 에디터가 다시 보여야 하므로 탭이 같을 때만 키운다
  const [maximizedPanel, setMaximizedPanel] = useState<{
    tabId: string | undefined
  }>()
  const isPanelMaximized =
    layout.isPanelVisible &&
    maximizedPanel !== undefined &&
    maximizedPanel.tabId === editorTabs.activeTabId
  const togglePanelMaximized = () =>
    setMaximizedPanel(
      isPanelMaximized ? undefined : { tabId: editorTabs.activeTabId },
    )

  // 작은 창 정보 (#143). 열린 탭 목록 밖에 따로 둔다. undefined면 창이 닫혀 있다
  const [gameWindow, setGameWindow] = useState<GameWindowState>()

  // 오목 초대 알림이 오목 화면을 여는 함수. 오목이 작은 창에 떠 있으면 거기서 두면 되므로 탭을 열지 않는다
  const openOmok = () => {
    if (gameWindow?.content !== 'omok') {
      editorTabs.openTab(toWebTabId('omok'))
    }
  }

  // 자유게시판 탭을 연다 (#278)
  const openCommunity = () => editorTabs.openTab(toWebTabId('community'))
  // community 줄을 누른 횟수. 늘어나면 자유게시판이 글 목록으로 돌아간다
  const [communityListRequestCount, setCommunityListRequestCount] = useState(0)
  const openCommunityList = () => {
    openCommunity()
    setCommunityListRequestCount((count) => count + 1)
  }

  const isAdmin = member?.role === 'ADMIN'
  // 관리자의 신고 처리 탭을 연다 (#390)
  const openReports = () => editorTabs.openTab(toWebTabId('reports'))
  // 신고를 처리한 횟수. 늘어나면 자유게시판이 글 목록을 다시 받는다
  const [handledReportCount, setHandledReportCount] = useState(0)
  const countHandledReport = () => setHandledReportCount((count) => count + 1)

  // 왼쪽 막대의 아이콘을 누르면 부른다.
  // Containers 아이콘은 사이드바를 열면서 자유게시판 탭도 연다. 다시 눌러 사이드바를 닫을 때는 탭을 건드리지 않는다
  const selectSideBarView = (view: SideBarView) => {
    const isClosing = layout.isSideBarVisible && layout.activeView === view
    layout.selectView(view)
    if (view === 'containers' && !isClosing) {
      openCommunity()
    }
  }

  // 메뉴 View에서 고른 화면을 보여 준다. 활동 막대 아이콘과 달리 이미 보고 있으면 닫지 않고 그대로 둔다
  // IntelliJ 화면은 왼쪽에 검색 창이 없어서, 검색을 고르면 아래쪽 Find 창을 연다
  const showSideBarView = (view: SideBarView) => {
    if (ideMode === 'intellij' && view === 'search') {
      layout.showPanelTool('find')
      return
    }
    if (!layout.isSideBarVisible || layout.activeView !== view) {
      selectSideBarView(view)
    }
  }

  // ⌘,(윈도우는 Ctrl+,)로 설정 모달을 연다
  // [React] useEffect + []: 화면이 처음 그려질 때 한 번 키 이벤트를 등록하고, 사라질 때 지운다
  // (setOpenModal은 React가 늘 같은 함수로 주므로 다시 등록할 필요가 없다)
  useEffect(() => {
    const openSettingsByShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.code === 'Comma') {
        event.preventDefault()
        setOpenModal({ kind: 'settings', section: 'Commonly Used' })
      }
    }
    window.addEventListener('keydown', openSettingsByShortcut)
    return () => window.removeEventListener('keydown', openSettingsByShortcut)
  }, [])

  // 폴더 구조 테마 바꾸기 (#70). 다른 프로젝트를 연 것처럼 바꾸되 보던 탭은 그대로 둔다
  // - 뉴스·기술 블로그·테크 피드 탭: 새 테마의 같은 파일 경로로 옮긴다 (ai.tsx → Ai.java)
  // - 프로젝트 파일 탭(package.json 등): 새 테마에도 같은 파일이 있으면 두고, 없으면 닫는다
  // - 탐색기에서 직접 만든 파일·폴더: 지우고 탭도 닫는다
  // - Welcome·약관 탭: 그대로
  const openWorkspace = (nextTheme: FolderStructureTheme) => {
    const nextLayout = WORKSPACE_LAYOUTS[nextTheme]
    const moveNewsFile = createPathMover(
      workspaceLayout,
      nextLayout,
      news.categories,
      techBlog.companies,
    )
    editorTabs.replaceTabs((tabId) => {
      const movedPath = moveNewsFile(tabId)
      if (movedPath !== undefined) {
        return movedPath
      }
      if (workspaceLayout.findProjectFile(tabId) !== undefined) {
        return nextLayout.findProjectFile(tabId) === undefined
          ? undefined
          : tabId
      }
      return explorerTree.isCreatedNode(tabId) ? undefined : tabId
    })
    explorerTree.clearCreatedNodes()
    dirtyFiles.forgetAllFiles()
  }

  const changeFolderStructureTheme = (nextTheme: FolderStructureTheme) => {
    openWorkspace(nextTheme)
    setStoredFolderStructureTheme(nextTheme)
    setHasPickedFolderStructureTheme(true)
  }

  // VSCode 화면 ↔ IntelliJ 화면. 열린 탭, 로그인, 검색어는 App이 들고 있는 값이라 그대로 남는다.
  // 폴더 구조 테마를 고른 적이 없으면 두 화면의 처음 테마가 달라서(React, Spring) 탭도 새 테마의 파일로 옮긴다.
  // 직접 만든 파일이나 저장하지 않은 내용이 있으면 옮기면서 사라지므로, 지금 테마를 고른 것으로 보고 그대로 둔다
  const changeIdeMode = (nextMode: IdeMode) => {
    const nextTheme = toFolderStructureTheme(nextMode)
    if (nextTheme !== folderStructureTheme) {
      if (explorerTree.hasCreatedNodes || dirtyFiles.dirtyPaths.size > 0) {
        setStoredFolderStructureTheme(folderStructureTheme)
        setHasPickedFolderStructureTheme(true)
      } else {
        openWorkspace(nextTheme)
      }
    }
    setIdeMode(nextMode)
  }

  // 설정 탭 Reset Layout: 끌어서 바꾼 크기를 처음으로, 닫은 영역은 다시 연다
  const resetLayout = () => {
    sideBarWidth.reset()
    vscodePanelHeight.reset()
    intellijPanelHeight.reset()
    secondarySideBarWidth.reset()
    layout.showAllParts()
  }

  // 터미널 cat용 뉴스 재료. 터미널은 스크롤로 더 불러올 수 없어서, 그 파일의 남은 기사를 끝까지 받아 둔다
  const loadAllNewsFileSources = async (
    path: string,
  ): Promise<NewsFileSources> => {
    const newsCategory = workspaceLayout.findNewsCategory(news.categories, path)
    const loadedCategory =
      newsCategory && (await news.loadAll(newsCategory.category))
    const techBlogCompany = workspaceLayout.findTechBlogCompany(
      techBlog.companies,
      path,
    )
    const loadedCompany =
      techBlogCompany && (await techBlog.loadAll(techBlogCompany.sourceId))
    return {
      // 구독한 기사와 구독한 글 파일은 키워드마다 5개만 보여 주는 파일이라 터미널 cat도 그대로 찍는다
      ...newsFileSources,
      newsCategories: news.categories.map((category) =>
        category.category === loadedCategory?.category
          ? loadedCategory
          : category,
      ),
      techBlogCompanies: techBlog.companies.map((company) =>
        company.sourceId === loadedCompany?.sourceId ? loadedCompany : company,
      ),
      geekNews:
        path === workspaceLayout.geekNewsFilePath
          ? await techFeed.loadAllGeekNews()
          : techFeed.geekNews,
    }
  }

  // 터미널 cd·ls·cat이 보는 폴더 구조. 탐색기와 같은 목록, 파일 내용은 에디터와 같은 내용.
  // 뉴스 파일은 Z 없이 바로 뉴스 배열을 보여 준다 (12/8 결정)
  const terminalFileSystem: TerminalFileSystem = {
    getChildren: explorerTree.getChildren,
    readFile: async (path) =>
      toNewsFileContentByPath(
        path,
        await loadAllNewsFileSources(path),
        workspaceLayout,
      ) ??
      findWelcomeGuide(path, ideMode)?.toMarkdown(workspaceLayout) ??
      workspaceLayout.findProjectFile(path)?.content ??
      dirtyFiles.getSavedContent(path),
    readLoadedNewsFile: (path) =>
      toNewsFileContentByPath(path, newsFileSources, workspaceLayout),
  }

  // 에디터의 Codex·Claude Code 버튼을 누르면 AI agent 창을 열고 그 탭을 보여준다
  const openAgent = (tab: AgentTab) => {
    setAgentTab(tab)
    layout.showSecondarySideBar()
  }

  // 왼쪽 막대의 Claude Code 버튼을 누르면 부른다.
  // Claude Code 탭이 이미 보이면 창을 닫고, 창이 닫혀 있거나 Codex 탭이 보이면 Claude Code 탭을 연다
  // [React] 창이 보이는지는 layout의 state라서, 값이 바뀌면 화면을 다시 그리며 창이 나타나거나 사라진다
  const toggleClaudeCode = () => {
    if (layout.isSecondarySideBarVisible && agentTab === 'claude-code') {
      layout.toggleSecondarySideBar()
      return
    }
    openAgent('claude-code')
  }

  const openFileFromPalette = (path: string) => {
    editorTabs.openTab(path)
    layout.closeCommandPalette()
  }

  // Command Palette에서 고른 줄이 있는 파일을 열고, 에디터가 그 줄로 이동하게 한다
  const revealSearchMatch = (match: NewsLineMatch, keyword: string) => {
    editorTabs.openTab(match.path)
    setSearchReveal({
      requestId: Date.now(),
      path: match.path,
      lineNumber: match.lineNumber,
      column: match.column,
      keyword,
    })
    layout.closeCommandPalette()
  }

  // 탐색기에서 파일을 만들거나 바꾸거나 지우면 열린 탭도 맞춰 준다
  const createExplorerNode = (
    parentPath: string,
    name: string,
    kind: ExplorerNodeKind,
  ) => {
    const path = explorerTree.createNode(parentPath, name, kind)
    if (path !== undefined && kind === 'file') {
      editorTabs.openTab(path)
    }
  }

  const renameExplorerNode = (path: string, newName: string) => {
    const newPath = explorerTree.renameNode(path, newName)
    if (newPath !== undefined) {
      editorTabs.renameTabsOf(path, newPath)
      dirtyFiles.renameFiles(path, newPath)
      moveFileContents(path, newPath)
    }
  }

  const deleteExplorerNode = (path: string) => {
    if (explorerTree.deleteNode(path)) {
      editorTabs.closeTabsOf(path)
      dirtyFiles.forgetFiles(path)
    }
  }

  // VSCode는 저장 안 한 탭을 닫을 때 물어보지만, 여기서는 고친 내용을 버리고 닫는다
  const discardUnsavedChanges = (tabIds: string[]) => {
    tabIds
      .filter((tabId) => dirtyFiles.dirtyPaths.has(tabId))
      .forEach((tabId) =>
        restoreFileContent(tabId, dirtyFiles.getSavedContent(tabId)),
      )
    dirtyFiles.discardChanges(tabIds)
  }
  const closeEditorTab = (tabId: string) => {
    discardUnsavedChanges([tabId])
    editorTabs.closeTab(tabId)
  }
  // keptTabId만 남기고 모두 닫는다. undefined면 전부 닫는다
  const closeTabsExcept = (keptTabId: string | undefined) => {
    discardUnsavedChanges(
      editorTabs.openTabIds.filter((tabId) => tabId !== keptTabId),
    )
    editorTabs.replaceTabs((tabId) => (tabId === keptTabId ? tabId : undefined))
  }

  // 탐색기 새로고침: 뉴스·기술 블로그·테크 피드를 다시 받는다
  const reloadNewsFiles = () => {
    news.reload()
    techBlog.reload()
    techFeed.reload()
  }

  // 에디터에 일을 시킨다. 도움말·게임처럼 에디터가 없는 탭을 보고 있으면 VSCode처럼 알려 준다
  const runInEditor = (run: (editor: EditorHandle) => void) => {
    if (editorHandleRef.current) {
      run(editorHandleRef.current)
    } else {
      notification.show('There is no active text editor.')
    }
  }

  // 메뉴 항목을 눌렀을 때 할 일 (appMenus.ts)
  const menuActions: AppMenuActions = {
    onNewFile: () => {
      // [React] flushSync: 탐색기를 바로 화면에 그린다. 그려져야 손잡이가 생겨 이름 입력칸을 띄울 수 있다
      flushSync(() => showSideBarView('explorer'))
      explorerHandleRef.current?.startNewFile()
    },
    onSave: () => runInEditor((editor) => editor.save()),
    onCloseEditor: () => {
      if (editorTabs.activeTabId !== undefined) {
        closeEditorTab(editorTabs.activeTabId)
      }
    },
    onRunEditorCommand: (commandId) =>
      runInEditor((editor) => editor.runCommand(commandId)),
    onOpenCommandPalette: layout.openCommandPalette,
    onShowView: showSideBarView,
    onShowTerminal: layout.showPanel,
    onGoBack: editorTabs.goBack,
    onGoForward: editorTabs.goForward,
    onRun: () => setIsServiceIntroOpen(true),
    // 패널이 닫혀 있으면 손잡이가 없다. 이때는 여는 것만으로 새 터미널이 생긴다.
    // IntelliJ 화면에서는 Find나 Run 창에 가려져 있을 수 있어서, 터미널을 더한 뒤에도 보여 준다
    onNewTerminal: () => {
      panelHandleRef.current?.addTerminal()
      layout.showPanel()
    },
    onOpenWelcome: () => editorTabs.openTab(WELCOME_TAB_ID),
    onOpenEasyWelcome: () => editorTabs.openTab(EASY_WELCOME_TAB_ID),
    onOpenTermsOfService: () => editorTabs.openTab(TERMS_OF_SERVICE_TAB_ID),
    onOpenPrivacyPolicy: () => editorTabs.openTab(PRIVACY_POLICY_TAB_ID),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onOpenContact: () => setIsContactOpen(true),
  }

  const openMyPage = (section: MyPageSection = 'Profile') => {
    setOpenModal({ kind: 'myPage', section })
  }

  const toggleRevealMode = () => {
    setRevealMode(revealMode === 'hold' ? 'toggle' : 'hold')
  }

  return {
    ideMode,
    changeIdeMode,
    news,
    techBlog,
    techFeed,
    techFeedSubscription,
    keywordFile,
    keywordModelVersion,
    newsFileSources,
    // 뉴스, 구독, 기술 블로그, 테크 피드 중 하나라도 불러오지 못했으면 true. 상태바에 알린다
    hasNewsLoadError:
      news.hasLoadError ||
      subscription.hasLoadError ||
      keywordFile.hasLoadError ||
      techBlog.hasLoadError ||
      techFeed.hasLoadError ||
      techFeedSubscription.hasLoadError,

    layout,
    selectSideBarView,
    resetLayout,
    sideBarWidth,
    panelHeight,
    panelHandleRef,
    isPanelMaximized,
    togglePanelMaximized,
    secondarySideBarWidth,
    agentTab,
    setAgentTab,
    unreadChatCount,
    chatRooms,
    unreadFriendChatCount,
    openAgent,
    toggleClaudeCode,

    workspaceLayout,
    explorerTree,
    createExplorerNode,
    renameExplorerNode,
    deleteExplorerNode,
    explorerHandleRef,
    reloadNewsFiles,
    terminalFileSystem,

    editorTabs,
    closeEditorTab,
    closeTabsExcept,
    editorHandleRef,
    openCommunityList,
    communityListRequestCount,
    isAdmin,
    openReports,
    handledReportCount,
    countHandledReport,
    dirtyFiles,
    disguiseEdits,
    isNewsRevealed,
    cursorPosition,
    setCursorPosition,
    jobFilter,
    setJobFilter,

    searchReveal,
    searchViewInput,
    setSearchViewInput,
    openFileFromPalette,
    revealSearchMatch,

    auth,
    member,
    // 닉네임 대신 이메일: 구글 회원 닉네임은 user000000으로 만들어져 어느 계정인지 알아보기 어렵다 (#161)
    accountName:
      member &&
      `${member.email} (${SIGN_IN_METHOD_LABELS[member.signInMethod]})`,
    signInFlow,
    signUpFlow,
    notification,

    openModal,
    openSettings,
    openPlugins,
    openMyPage,
    closeModal,
    changePassword,
    gameWindow,
    setGameWindow,
    openOmok,
    isServiceIntroOpen,
    setIsServiceIntroOpen,
    isShortcutsOpen,
    setIsShortcutsOpen,
    isContactOpen,
    setIsContactOpen,
    menuActions,

    platform,
    setPlatform,
    colorTheme,
    setColorTheme,
    iconTheme,
    setIconTheme,
    materialIcons,
    fontSize,
    setFontSize,
    revealMode,
    setRevealMode,
    toggleRevealMode,
    folderStructureTheme,
    changeFolderStructureTheme,
  }
}

// useWorkbench가 돌려주는 값 전체의 타입. 화면 컴포넌트가 props로 받을 때 쓴다
export type WorkbenchState = ReturnType<typeof useWorkbench>
