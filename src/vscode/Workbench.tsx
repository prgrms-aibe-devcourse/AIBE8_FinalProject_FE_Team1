import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { detectPlatform, PLATFORMS } from './platform'
import { PlatformContext } from './usePlatform'
import { ActivityBar } from './ActivityBar'
import { CommandPalette } from './CommandPalette'
import { EditorArea } from './EditorArea'
import { ModalEditor } from './ModalEditor'
import { MyPage, type MyPageSection } from './MyPage'
import { SettingsPage, type SettingSection } from './SettingsPage'
import { COLOR_THEMES, DEFAULT_COLOR_THEME } from './colorThemes'
import { useColorTheme } from './useColorTheme'
import {
  DEFAULT_ICON_THEME,
  ICON_THEMES,
  MaterialIconsContext,
  useLoadedMaterialIcons,
} from './useIconTheme'
import { MAX_FONT_SIZE, MIN_FONT_SIZE } from './SettingsPage'
import { ExplorerView, type ExplorerHandle } from './ExplorerView'
import { ExtensionsView } from './ExtensionsView'
import { CommunityView } from './CommunityView'
import { ContainersView } from './ContainersView'
import { GameWindow, type GameWindowState } from './GameWindow'
import { Panel, type PanelHandle } from './Panel'
import type { AppMenuActions } from './appMenus'
import type { EditorHandle } from './NewsEditor'
import { Sash } from './Sash'
import { QuickInput } from './QuickInput'
import { ServiceIntroDialog } from './ServiceIntroDialog'
import { ShortcutsDialog } from './ShortcutsDialog'
import { ContactDialog } from './ContactDialog'
import { SecondarySideBar, type AgentTab } from './SecondarySideBar'
import { SideBar } from './SideBar'
import { SearchView } from './SearchView'
import { StatusBar } from './StatusBar'
import { TitleBar } from './TitleBar'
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
import { NotificationToast } from './NotificationToast'
import { OmokInviteToasts } from './OmokInviteToasts'
import { useNotification } from './useNotification'
import { useUnreadChatCount } from '../domains/chat/useUnreadChatCount'
import { useAuth } from '../domains/member/useAuth'
import { useSignInFlow } from '../domains/member/useSignInFlow'
import { SIGN_IN_METHOD_LABELS } from '../api/member'
import { startGoogleLogin } from '../domains/member/googleLogin'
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
import { useResizableSize, type SizeLimits } from './useResizableSize'
import { REVEAL_MODES, useRevealKey, type RevealMode } from './useRevealKey'
import { useDisguiseEdits } from './useDisguiseEdits'
import { isNumber, isOneOf, useStoredState } from '../shared/useStoredState'
import { useWorkbenchLayout, type SideBarView } from './useWorkbenchLayout'
import type { CursorPosition, SearchReveal } from './NewsEditor'
import { moveFileContents, restoreFileContent } from './editorModels'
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
  WorkspaceLayoutContext,
  type FolderStructureTheme,
} from './workspaceLayout'
import type { NewsLineMatch } from '../domains/news/searchNews'
import { findWelcomeGuide } from './welcomeGuide'
import styles from './Workbench.module.css'

const START_CURSOR_POSITION: CursorPosition = { lineNumber: 1, column: 1 }
// 에디터 처음 글자 크기 (설정 탭 Font Size)
const DEFAULT_FONT_SIZE = 16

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
const SECONDARY_SIDE_BAR_WIDTH: SizeLimits = {
  storageKey: 'secondarySideBarWidth',
  initial: 380,
  // 가장 좁을 때 위쪽 줄에 Codex·Claude Code 탭과 닫기 버튼이 다 들어가는 너비 (#144)
  min: 250,
  max: 700,
}

// VSCode 화면 전체 배치. 각 영역의 열림 상태와 열린 탭을 여기서 관리한다
export function Workbench() {
  const news = useNewsCategories()
  const techBlog = useTechBlog()
  const techFeed = useTechFeed()
  const layout = useWorkbenchLayout()
  const editorTabs = useEditorTabs()
  // 폴더 구조 테마 (#70). 설정 모달 Appearance에서 고르고, 브라우저에 저장한다
  const [folderStructureTheme, setFolderStructureTheme] = useStoredState(
    'folderStructureTheme',
    DEFAULT_FOLDER_STRUCTURE_THEME,
    isOneOf(FOLDER_STRUCTURE_THEMES),
  )
  // 탐색기에 보이는 가짜 프로젝트의 파일 배치 (#137). 고른 폴더 구조 테마를 따른다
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
  // 도메인끼리는 서로 import하지 않아서(member → game) 둘을 함께 쓰는 Workbench가 이어 준다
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
  // 오른쪽 아래 알림 창 (#177). 키워드 구독이 실패한 이유를 몇 초 동안 보여 준다
  const notification = useNotification()
  // 키워드 파일의 키워드 목록과 브레이크포인트 구독 (KEYWORD-04, #177).
  // 비로그인으로 누르면 로그인 선택창, 구독이 바뀌면 구독한 키워드 기사 파일을 첫 페이지부터 다시 불러온다
  const keywordFile = useKeywordFile({
    isSignedIn: auth.authState.status === 'signedIn',
    onSignInRequired: () => signInFlow.open(),
    onSubscriptionChanged: () => void subscription.reload(),
    onError: notification.show,
  })
  // 테크 피드 키워드 구독 (techfeed/subscription 폴더). 뉴스 키워드 구독과 따로 센다.
  // 뉴스처럼 비로그인으로 누르면 로그인 선택창을 열고, 실패하면 같은 알림 창에 띄운다
  const techFeedSubscription = useTechFeedSubscription({
    isSignedIn: auth.authState.status === 'signedIn',
    onSignInRequired: () => signInFlow.open(),
    onError: notification.show,
  })
  // 에디터와 터미널이 테크 피드 구독 폴더 파일 내용을 만들 재료
  const techFeedSubscriptionSources = {
    keywordGroups: techFeedSubscription.keywordGroups,
    subscribedKeywordIds: techFeedSubscription.subscribedKeywordIds,
    subscribedBlocks: techFeedSubscription.subscribedBlocks,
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
  const [searchReveal, setSearchReveal] = useState<SearchReveal>()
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
  // 화면 색을 바꾸고 터미널 색을 돌려준다 (useColorTheme.ts)
  const terminalColors = useColorTheme(colorTheme)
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
  const panelHeight = useResizableSize(PANEL_HEIGHT)
  const secondarySideBarWidth = useResizableSize(SECONDARY_SIDE_BAR_WIDTH)

  // 지금 열린 모달 (#134). 설정·마이페이지는 에디터 탭이 아니라 화면 위에 뜨는 모달로 연다
  // - settings: section은 처음 보여 줄 목차 (톱니바퀴 메뉴 Themes → Appearance)
  // - myPage: 마이페이지
  // undefined면 모달이 닫혀 있다. 한 번에 하나만 열린다
  const [openModal, setOpenModal] = useState<
    | { kind: 'settings'; section: SettingSection }
    | { kind: 'myPage'; section: MyPageSection }
  >()
  const openSettings = (section: SettingSection = 'Commonly Used') => {
    setOpenModal({ kind: 'settings', section })
  }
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

  // 작은 창 정보 (#143). 열린 탭 목록 밖에 따로 둔다. undefined면 창이 닫혀 있다
  const [gameWindow, setGameWindow] = useState<GameWindowState>()
  const openCommunity = () => editorTabs.openTab(toWebTabId('community'))
  // community 줄을 누른 횟수. 늘어나면 자유게시판이 글 목록으로 돌아간다
  const [communityListRequestCount, setCommunityListRequestCount] = useState(0)
  const openCommunityList = () => {
    openCommunity()
    setCommunityListRequestCount((count) => count + 1)
  }

  // Containers 아이콘은 사이드바를 열면서 자유게시판 탭도 연다. 다시 눌러 사이드바를 닫을 때는 탭을 건드리지 않는다
  const selectSideBarView = (view: SideBarView) => {
    const isClosing = layout.isSideBarVisible && layout.activeView === view
    layout.selectView(view)
    if (view === 'containers' && !isClosing) {
      openCommunity()
    }
  }

  // 메뉴 View에서 고른 화면을 보여 준다. 활동 막대 아이콘과 달리 이미 보고 있으면 닫지 않고 그대로 둔다
  const showSideBarView = (view: SideBarView) => {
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
  const changeFolderStructureTheme = (nextTheme: FolderStructureTheme) => {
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
    setFolderStructureTheme(nextTheme)
  }

  // 설정 탭 Reset Layout: 끌어서 바꾼 크기를 처음으로, 닫은 영역은 다시 연다
  const resetLayout = () => {
    sideBarWidth.reset()
    panelHeight.reset()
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
      newsCategories: news.categories.map((category) =>
        category.category === loadedCategory?.category
          ? loadedCategory
          : category,
      ),
      // 구독한 기사 파일은 키워드마다 5개만 보여 주는 파일이라 터미널 cat도 그대로 찍는다 (테크 피드 구독한 글 파일과 같다)
      subscribedNews: subscription.subscribedNews,
      keywordGroups: keywordFile.keywordGroups,
      techBlogCompanies: techBlog.companies.map((company) =>
        company.sourceId === loadedCompany?.sourceId ? loadedCompany : company,
      ),
      geekNews:
        path === workspaceLayout.geekNewsFilePath
          ? await techFeed.loadAllGeekNews()
          : techFeed.geekNews,
      hackerNews: techFeed.hackerNews,
      // 구독한 글 파일은 키워드마다 5개만 보여 주는 파일이라 터미널 cat도 그대로 찍는다
      techFeedSubscription: techFeedSubscriptionSources,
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
      findWelcomeGuide(path)?.toMarkdown(workspaceLayout) ??
      workspaceLayout.findProjectFile(path)?.content ??
      dirtyFiles.getSavedContent(path),
    readLoadedNewsFile: (path) =>
      toNewsFileContentByPath(
        path,
        {
          newsCategories: news.categories,
          subscribedNews: subscription.subscribedNews,
          keywordGroups: keywordFile.keywordGroups,
          techBlogCompanies: techBlog.companies,
          geekNews: techFeed.geekNews,
          hackerNews: techFeed.hackerNews,
          techFeedSubscription: techFeedSubscriptionSources,
        },
        workspaceLayout,
      ),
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

  // 에디터에 일을 시킨다. 도움말·게임처럼 에디터가 없는 탭을 보고 있으면 VSCode처럼 알려 준다
  const runInEditor = (run: (editor: EditorHandle) => void) => {
    if (editorHandleRef.current) {
      run(editorHandleRef.current)
    } else {
      notification.show('There is no active text editor.')
    }
  }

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
    // 패널이 닫혀 있으면 여는 것만으로 새 터미널이 생긴다
    onNewTerminal: () => {
      if (panelHandleRef.current) {
        panelHandleRef.current.addTerminal()
      } else {
        layout.showPanel()
      }
    },
    onOpenWelcome: () => editorTabs.openTab(WELCOME_TAB_ID),
    onOpenEasyWelcome: () => editorTabs.openTab(EASY_WELCOME_TAB_ID),
    onOpenTermsOfService: () => editorTabs.openTab(TERMS_OF_SERVICE_TAB_ID),
    onOpenPrivacyPolicy: () => editorTabs.openTab(PRIVACY_POLICY_TAB_ID),
    onOpenShortcuts: () => setIsShortcutsOpen(true),
    onOpenContact: () => setIsContactOpen(true),
  }

  return (
    // [React] Provider로 감싼 안쪽 컴포넌트는 모두 usePlatform()으로 platform 값을 꺼내 쓸 수 있다
    <PlatformContext.Provider value={platform}>
      {/* [React] Provider 안쪽의 FileIcon·FolderIcon이 useMaterialIcons()로 이 값을 꺼낸다 */}
      <MaterialIconsContext.Provider value={materialIcons}>
        {/* [React] Provider 안쪽의 탐색기·탭·에디터·검색이 useWorkspaceLayout()으로 파일 배치를 꺼낸다 */}
        <WorkspaceLayoutContext.Provider value={workspaceLayout}>
          <div className={styles.workbench}>
            <TitleBar
              isSideBarVisible={layout.isSideBarVisible}
              isPanelVisible={layout.isPanelVisible}
              isSecondarySideBarVisible={layout.isSecondarySideBarVisible}
              unreadChatCount={unreadChatCount}
              onToggleSideBar={layout.toggleSideBar}
              onTogglePanel={layout.togglePanel}
              onToggleSecondarySideBar={layout.toggleSecondarySideBar}
              onResetLayout={resetLayout}
              menuActions={menuActions}
            />
            <div className={styles.main}>
              <ActivityBar
                activeView={
                  layout.isSideBarVisible ? layout.activeView : undefined
                }
                onSelectView={selectSideBarView}
                dirtyFileCount={dirtyFiles.dirtyPaths.size}
                onToggleClaudeCode={toggleClaudeCode}
                onOpenCommandPalette={layout.openCommandPalette}
                onOpenSettings={openSettings}
                onSignIn={signInFlow.open}
                onSignUp={signUpFlow.open}
                onSignInWithGoogle={startGoogleLogin}
                isSignedIn={member !== undefined}
                // 닉네임 대신 이메일: 구글 회원 닉네임은 user000000으로 만들어져 어느 계정인지 알아보기 어렵다 (#161)
                accountName={
                  member &&
                  `${member.email} (${SIGN_IN_METHOD_LABELS[member.signInMethod]})`
                }
                onOpenMyPage={(section) =>
                  setOpenModal({
                    kind: 'myPage',
                    section: section ?? 'Profile',
                  })
                }
                onOpenSubscribedKeywords={() =>
                  editorTabs.openTab(workspaceLayout.keywordFilePath)
                }
                onSignOut={() => void auth.signOut()}
              />
              {/* [React] 조건 && <컴포넌트>: 조건이 true일 때만 그린다. 사이드바를 닫으면 경계선도 같이 사라진다 */}
              {/* [React] <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 한 번에 돌려줄 때 쓴다 */}
              {layout.isSideBarVisible && (
                <>
                  <SideBar
                    width={sideBarWidth.size}
                    activeView={layout.activeView}
                    explorer={
                      <ExplorerView
                        // [React] key: 테마가 바뀌면 탐색기를 새로 만들어, 펼친 폴더를 새 테마의 처음 상태로 되돌린다
                        key={folderStructureTheme}
                        activeTabId={editorTabs.activeTabId}
                        getChildren={explorerTree.getChildren}
                        isProtected={explorerTree.isProtected}
                        onOpenFile={editorTabs.openTab}
                        onCreateNode={createExplorerNode}
                        onRenameNode={renameExplorerNode}
                        onDeleteNode={deleteExplorerNode}
                        onRefresh={() => {
                          news.reload()
                          techBlog.reload()
                          techFeed.reload()
                        }}
                        handleRef={explorerHandleRef}
                      />
                    }
                    search={
                      <SearchView
                        newsCategories={news.categories}
                        input={searchViewInput}
                        onInputChange={setSearchViewInput}
                        onSelectMatch={revealSearchMatch}
                      />
                    }
                    extensions={
                      <ExtensionsView
                        onOpenGame={(page) =>
                          editorTabs.openTab(toWebTabId(page))
                        }
                      />
                    }
                    containers={
                      <ContainersView onOpenCommunity={openCommunityList} />
                    }
                    onInitializeRepository={() =>
                      notification.show(
                        "Git not found. Install it or configure it using the 'git.path' setting.",
                      )
                    }
                    onRunAndDebug={menuActions.onRun}
                  />
                  {/* 사이드바 | 에디터 경계. 오른쪽으로 끌면 사이드바가 넓어진다 */}
                  <Sash
                    orientation="vertical"
                    size={sideBarWidth.size}
                    growDirection={1}
                    onResize={sideBarWidth.resize}
                  />
                </>
              )}
              <div className={styles.center}>
                <EditorArea
                  newsCategories={news.categories}
                  openTabIds={editorTabs.openTabIds}
                  activeTabId={editorTabs.activeTabId}
                  onOpenFile={editorTabs.openTab}
                  onSelectTab={editorTabs.selectTab}
                  onCloseTab={closeEditorTab}
                  onCloseOtherTabs={() =>
                    closeTabsExcept(editorTabs.activeTabId)
                  }
                  onCloseAllTabs={() => closeTabsExcept(undefined)}
                  isHidden={isPanelMaximized}
                  editorHandleRef={editorHandleRef}
                  dirtyPaths={dirtyFiles.dirtyPaths}
                  searchReveal={searchReveal}
                  onCursorChange={setCursorPosition}
                  onContentChange={dirtyFiles.changeContent}
                  onSave={dirtyFiles.saveFile}
                  onRun={layout.showPanel}
                  onOpenAgent={openAgent}
                  isNewsRevealed={isNewsRevealed}
                  editedDisguiseCodeByPath={disguiseEdits.editedCodeByPath}
                  onDisguiseCodeChange={disguiseEdits.updateCode}
                  onLoadMoreNews={news.loadMore}
                  subscribedNews={subscription.subscribedNews}
                  keywordGroups={keywordFile.keywordGroups}
                  subscribedKeywordIds={keywordFile.subscribedKeywordIds}
                  onToggleKeywordSubscription={(keywordId) =>
                    void keywordFile.toggleSubscription(keywordId)
                  }
                  techBlogCompanies={techBlog.companies}
                  onLoadMoreTechBlog={techBlog.loadMore}
                  geekNews={techFeed.geekNews}
                  hackerNews={techFeed.hackerNews}
                  onLoadMoreGeekNews={techFeed.loadMoreGeekNews}
                  techFeedSubscription={techFeedSubscriptionSources}
                  onToggleTechFeedSubscription={
                    techFeedSubscription.toggleSubscription
                  }
                  fontSize={fontSize}
                  colorTheme={colorTheme}
                  windowContent={gameWindow?.content}
                  onOpenWindow={(page) => setGameWindow({ content: page })}
                  community={
                    <CommunityView
                      memberId={memberId}
                      isAdmin={member?.role === 'ADMIN'}
                      listRequestCount={communityListRequestCount}
                      onSignInRequired={() => signInFlow.open()}
                      onError={notification.show}
                    />
                  }
                />
                {layout.isPanelVisible && (
                  <>
                    {/* 에디터 / 터미널 경계. 아래로 끌면 터미널이 낮아진다. 터미널을 크게 키웠으면 끌 경계가 없다 */}
                    {!isPanelMaximized && (
                      <Sash
                        orientation="horizontal"
                        size={panelHeight.size}
                        growDirection={-1}
                        onResize={panelHeight.resize}
                      />
                    )}
                    <Panel
                      // [React] key: 테마가 바뀌면 터미널을 새로 연다. 지금 폴더(cd)가 새 테마에는 없을 수 있어서다
                      key={folderStructureTheme}
                      handleRef={panelHandleRef}
                      isMaximized={isPanelMaximized}
                      onToggleMaximized={() =>
                        setMaximizedPanel(
                          isPanelMaximized
                            ? undefined
                            : { tabId: editorTabs.activeTabId },
                        )
                      }
                      height={panelHeight.size}
                      newsCategories={news.categories}
                      fileSystem={terminalFileSystem}
                      terminalColors={terminalColors}
                      onClose={layout.togglePanel}
                    />
                  </>
                )}
              </div>
              {layout.isSecondarySideBarVisible && (
                <>
                  {/* 에디터 | AI agent 창 경계. 오른쪽으로 끌면 AI agent 창이 좁아진다 */}
                  <Sash
                    orientation="vertical"
                    size={secondarySideBarWidth.size}
                    growDirection={-1}
                    onResize={secondarySideBarWidth.resize}
                  />
                  <SecondarySideBar
                    width={secondarySideBarWidth.size}
                    activeTab={agentTab}
                    onSelectTab={setAgentTab}
                    onClose={layout.toggleSecondarySideBar}
                    isSignedIn={auth.authState.status === 'signedIn'}
                    memberId={memberId}
                    onSignIn={() => signInFlow.open()}
                    onSignOut={() => void auth.signOut()}
                    onOpenSettings={() => openSettings()}
                    onOpenShortcuts={() => setIsShortcutsOpen(true)}
                    unreadChatCount={unreadChatCount}
                  />
                </>
              )}
            </div>
            {layout.isCommandPaletteOpen && (
              <CommandPalette
                newsCategories={news.categories}
                onOpenFile={openFileFromPalette}
                onOpenFileKeepingPalette={editorTabs.openTab}
                onSelectMatch={revealSearchMatch}
                onClose={layout.closeCommandPalette}
              />
            )}
            {/* 로그인·회원가입 선택창. 한 번에 하나만 열린다 */}
            {signInFlow.step && (
              <QuickInput
                step={signInFlow.step}
                isBusy={signInFlow.isBusy}
                onClose={signInFlow.close}
              />
            )}
            {signUpFlow.step && (
              <QuickInput
                step={signUpFlow.step}
                isBusy={signUpFlow.isBusy}
                onClose={signUpFlow.close}
              />
            )}
            {/* [React] isServiceIntroOpen이 true일 때만 서비스 소개 창을 그린다 */}
            {/* [React] 열린 모달 종류에 맞춰 설정 또는 마이페이지 모달 하나만 그린다 */}
            {openModal?.kind === 'settings' && (
              <ModalEditor
                icon="settings-gear"
                title="Settings"
                onClose={closeModal}
              >
                {/* [React] key: 다른 목차로 다시 열면(⌘, → Themes) 설정 화면을 그 목차로 새로 그린다 */}
                <SettingsPage
                  key={openModal.section}
                  initialSection={openModal.section}
                  colorTheme={colorTheme}
                  onColorThemeChange={setColorTheme}
                  iconTheme={iconTheme}
                  onIconThemeChange={setIconTheme}
                  folderStructureTheme={folderStructureTheme}
                  onFolderStructureThemeChange={changeFolderStructureTheme}
                  fontSize={fontSize}
                  onFontSizeChange={setFontSize}
                  platform={platform}
                  onPlatformChange={setPlatform}
                  revealMode={revealMode}
                  onRevealModeChange={setRevealMode}
                  onResetLayout={resetLayout}
                />
              </ModalEditor>
            )}
            {openModal?.kind === 'myPage' && (
              <ModalEditor icon="account" title="My Page" onClose={closeModal}>
                <MyPage
                  member={member}
                  initialSection={openModal.section}
                  onNicknameChange={auth.changeNickname}
                  onPasswordChange={changePassword}
                  onWithdraw={auth.withdraw}
                />
              </ModalEditor>
            )}
            {/* [React] 창 정보가 있을 때만 작은 창을 그린다. 닫으면 창 정보를 비운다 */}
            {gameWindow && (
              <GameWindow
                gameWindow={gameWindow}
                onClose={() => setGameWindow(undefined)}
              />
            )}
            {isServiceIntroOpen && (
              <ServiceIntroDialog
                onClose={() => setIsServiceIntroOpen(false)}
              />
            )}
            {isShortcutsOpen && (
              <ShortcutsDialog onClose={() => setIsShortcutsOpen(false)} />
            )}
            {isContactOpen && (
              <ContactDialog onClose={() => setIsContactOpen(false)} />
            )}
            {/* 오른쪽 아래 알림들. 여러 개면 위로 쌓인다 */}
            <div className={styles.notifications}>
              {/* 오목 초대 알림. 오목이 작은 창에 떠 있으면 거기서 두면 되므로 탭을 열지 않는다 */}
              <OmokInviteToasts
                onOpenOmok={() => {
                  if (gameWindow?.content !== 'omok') {
                    editorTabs.openTab(toWebTabId('omok'))
                  }
                }}
              />
              {/* [React] 알림이 있을 때만 그린다. 몇 초 뒤 또는 X를 누르면 사라진다 */}
              {notification.notification && (
                <NotificationToast
                  notification={notification.notification}
                  onClose={notification.close}
                />
              )}
            </div>
            <StatusBar
              activeTabId={editorTabs.activeTabId}
              cursorPosition={cursorPosition}
              hasNewsLoadError={
                news.hasLoadError ||
                subscription.hasLoadError ||
                keywordFile.hasLoadError ||
                techBlog.hasLoadError ||
                techFeed.hasLoadError ||
                techFeedSubscription.hasLoadError
              }
              revealMode={revealMode}
              onToggleRevealMode={() =>
                setRevealMode(revealMode === 'hold' ? 'toggle' : 'hold')
              }
            />
          </div>
        </WorkspaceLayoutContext.Provider>
      </MaterialIconsContext.Provider>
    </PlatformContext.Provider>
  )
}
