import type { FolderStructureTheme } from '../vscode/workspaceLayout'

// 실행 버튼을 눌렀을 때 Run 창에 나오는 가짜 로그. 실제로 실행되는 것은 없다.
// 화면 코드는 없고 내용과 나오는 시각만 정한다. 색은 RunToolWindow.module.css가 style 이름마다 정한다
export type ConsoleStyle =
  | 'command'
  | 'faint'
  | 'level'
  | 'pid'
  | 'logger'
  | 'success'
  | 'link'
  | 'strong'

// 색이 같은 글자 한 토막. style이 없으면 기본 글자색이다
export type ConsoleSegment = { text: string; style?: ConsoleStyle }

export type ConsoleLine = ConsoleSegment[]

export type RunLogEntry = {
  // 실행을 누르고 몇 ms 뒤에 나오는지
  delayMs: number
  line: ConsoleLine
}

// 실행을 누른 시각과 프로세스 번호. 로그에 적힌다
export type RunStart = { startedAt: Date; pid: number }

export const EXIT_LINES: ConsoleLine[] = [
  [],
  [
    {
      text: 'Process finished with exit code 130 (interrupted by signal 2:SIGINT)',
      style: 'command',
    },
  ],
]

const PROJECT_PATH = '~/projects/teum'

const SPRING_BANNER = [
  '',
  '  .   ____          _            __ _ _',
  " /\\\\ / ___'_ __ _ _(_)_ __  __ _ \\ \\ \\ \\",
  "( ( )\\___ | '_ | '_| | '_ \\/ _` | \\ \\ \\ \\",
  ' \\\\/  ___)| |_)| | | | | || (_| |  ) ) ) )',
  "  '  |____| .__|_| |_|_| |_\\__, | / / / /",
  ' =========|_|==============|___/=/_/_/_/',
]
const SPRING_BANNER_START_MS = 260
const SPRING_BANNER_LINE_MS = 25

// [나오는 시각(ms), 클래스 이름, 메시지]. 클래스 이름은 Spring Boot가 40칸에 맞춰 줄인 모양 그대로다
const SPRING_MESSAGES: [number, string, string][] = [
  [
    560,
    'com.dashboard.DashboardApplication',
    `Starting DashboardApplication using Java 21.0.5 with PID {pid} (${PROJECT_PATH}/build/classes/java/main started by dev in ${PROJECT_PATH})`,
  ],
  [
    570,
    'com.dashboard.DashboardApplication',
    'No active profile set, falling back to 1 default profile: "default"',
  ],
  [
    840,
    '.s.d.r.c.RepositoryConfigurationDelegate',
    'Bootstrapping Spring Data JPA repositories in DEFAULT mode.',
  ],
  [
    890,
    '.s.d.r.c.RepositoryConfigurationDelegate',
    'Finished Spring Data repository scanning in 41 ms. Found 3 JPA repository interfaces.',
  ],
  [
    1130,
    'o.s.b.w.embedded.tomcat.TomcatWebServer',
    'Tomcat initialized with port 8080 (http)',
  ],
  [1150, 'o.apache.catalina.core.StandardService', 'Starting service [Tomcat]'],
  [
    1155,
    'o.apache.catalina.core.StandardEngine',
    'Starting Servlet engine: [Apache Tomcat/10.1.34]',
  ],
  [
    1190,
    'o.a.c.c.C.[Tomcat].[localhost].[/]',
    'Initializing Spring embedded WebApplicationContext',
  ],
  [
    1195,
    'w.s.c.ServletWebServerApplicationContext',
    'Root WebApplicationContext: initialization completed in 612 ms',
  ],
  [1330, 'com.zaxxer.hikari.HikariDataSource', 'HikariPool-1 - Starting...'],
  [
    1450,
    'com.zaxxer.hikari.pool.HikariPool',
    'HikariPool-1 - Added connection conn0: url=jdbc:h2:mem:dashboard user=SA',
  ],
  [
    1455,
    'com.zaxxer.hikari.HikariDataSource',
    'HikariPool-1 - Start completed.',
  ],
  [
    1530,
    'org.flywaydb.core.FlywayExecutor',
    'Database: jdbc:h2:mem:dashboard (H2 2.3)',
  ],
  [
    1590,
    'o.f.core.internal.command.DbValidate',
    'Successfully validated 1 migration (execution time 00:00.009s)',
  ],
  [
    1630,
    'o.f.core.internal.command.DbMigrate',
    'Migrating schema "PUBLIC" to version "1 - create dashboard tables"',
  ],
  [
    1670,
    'o.f.core.internal.command.DbMigrate',
    'Successfully applied 1 migration to schema "PUBLIC", now at version v1 (execution time 00:00.024s)',
  ],
  [
    1780,
    'o.hibernate.jpa.internal.util.LogHelper',
    'HHH000204: Processing PersistenceUnitInfo [name: default]',
  ],
  [
    1840,
    'org.hibernate.Version',
    'HHH000412: Hibernate ORM core version 6.6.4.Final',
  ],
  [
    2230,
    'j.LocalContainerEntityManagerFactoryBean',
    "Initialized JPA EntityManagerFactory for persistence unit 'default'",
  ],
  [
    2540,
    'o.s.b.w.embedded.tomcat.TomcatWebServer',
    "Tomcat started on port 8080 (http) with context path '/'",
  ],
  [
    2560,
    'com.dashboard.DashboardApplication',
    'Started DashboardApplication in 2.284 seconds (process running for 2.56)',
  ],
]

// 폴더 구조 테마마다 로그를 만드는 함수. 실행 설정 이름(runConfigurations.ts)과 맞춘다
const RUN_LOG_FACTORIES: Record<
  FolderStructureTheme,
  (start: RunStart) => RunLogEntry[]
> = {
  react: () => toViteLog('dashboard@0.0.0'),
  vue: () => toViteLog('dashboard@0.0.0'),
  nextjs: toNextLog,
  vanilla: toStaticServerLog,
  spring: toSpringLog,
  django: toDjangoLog,
}

export function createRunLog(
  theme: FolderStructureTheme,
  start: RunStart,
): RunLogEntry[] {
  return RUN_LOG_FACTORIES[theme](start)
}

function toSpringLog({ startedAt, pid }: RunStart): RunLogEntry[] {
  const bannerEndMs =
    SPRING_BANNER_START_MS + SPRING_BANNER.length * SPRING_BANNER_LINE_MS
  return [
    toCommand(
      `java -XX:TieredStopAtLevel=1 -Dspring.output.ansi.enabled=always -Dfile.encoding=UTF-8 -classpath ${PROJECT_PATH}/build/classes/java/main:${PROJECT_PATH}/build/resources/main com.dashboard.DashboardApplication`,
    ),
    ...SPRING_BANNER.map((text, index) => ({
      delayMs: SPRING_BANNER_START_MS + index * SPRING_BANNER_LINE_MS,
      line: [{ text }],
    })),
    { delayMs: bannerEndMs, line: [] },
    {
      delayMs: bannerEndMs,
      line: [
        { text: ' :: Spring Boot ::', style: 'success' },
        { text: '                (v3.4.1)', style: 'faint' },
      ],
    },
    { delayMs: bannerEndMs, line: [] },
    ...SPRING_MESSAGES.map(([delayMs, logger, message]): RunLogEntry => {
      const time = new Date(startedAt.getTime() + delayMs)
      return {
        delayMs,
        line: [
          { text: toIsoTime(time), style: 'faint' },
          { text: '  INFO', style: 'level' },
          { text: ` ${pid}`, style: 'pid' },
          { text: ' --- [dashboard] [           main] ', style: 'faint' },
          { text: logger.padEnd(40), style: 'logger' },
          { text: ' : ', style: 'faint' },
          { text: message.replace('{pid}', String(pid)) },
        ],
      }
    }),
  ]
}

function toViteLog(packageName: string): RunLogEntry[] {
  return [
    toCommand('npm run dev'),
    { delayMs: 350, line: [] },
    { delayMs: 350, line: [{ text: `> ${packageName} dev` }] },
    { delayMs: 380, line: [{ text: '> vite' }] },
    { delayMs: 380, line: [] },
    {
      delayMs: 2050,
      line: [
        { text: '  VITE v7.0.0', style: 'success' },
        { text: '  ready in ', style: 'faint' },
        { text: '1642', style: 'strong' },
        { text: ' ms' },
      ],
    },
    { delayMs: 2050, line: [] },
    {
      delayMs: 2120,
      line: [
        { text: '  ➜', style: 'success' },
        { text: '  Local:   ', style: 'strong' },
        { text: 'http://localhost:5173/', style: 'link' },
      ],
    },
    {
      delayMs: 2180,
      line: [
        { text: '  ➜  Network: use ', style: 'faint' },
        { text: '--host', style: 'strong' },
        { text: ' to expose', style: 'faint' },
      ],
    },
    {
      delayMs: 2240,
      line: [{ text: '  ➜  press h + enter to show help', style: 'faint' }],
    },
  ]
}

function toNextLog(): RunLogEntry[] {
  return [
    toCommand('npm run dev'),
    { delayMs: 350, line: [] },
    { delayMs: 350, line: [{ text: '> dashboard@0.1.0 dev' }] },
    { delayMs: 380, line: [{ text: '> next dev' }] },
    { delayMs: 380, line: [] },
    { delayMs: 900, line: [{ text: '   ▲ Next.js 15.1.0', style: 'strong' }] },
    {
      delayMs: 930,
      line: [
        { text: '   - Local:        ' },
        { text: 'http://localhost:3000', style: 'link' },
      ],
    },
    { delayMs: 930, line: [] },
    {
      delayMs: 1000,
      line: [{ text: ' ✓', style: 'success' }, { text: ' Starting...' }],
    },
    {
      delayMs: 2380,
      line: [{ text: ' ✓', style: 'success' }, { text: ' Ready in 1486ms' }],
    },
  ]
}

function toDjangoLog({ startedAt }: RunStart): RunLogEntry[] {
  const checkedAt = new Date(startedAt.getTime() + 2200)
  const date = checkedAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  })
  const time = checkedAt.toLocaleTimeString('en-GB')
  return [
    toCommand(`python ${PROJECT_PATH}/manage.py runserver`),
    {
      delayMs: 600,
      line: [{ text: 'Watching for file changes with StatReloader' }],
    },
    { delayMs: 950, line: [{ text: 'Performing system checks...' }] },
    { delayMs: 950, line: [] },
    {
      delayMs: 2000,
      line: [{ text: 'System check identified no issues (0 silenced).' }],
    },
    { delayMs: 2200, line: [{ text: `${date} - ${time}` }] },
    {
      delayMs: 2230,
      line: [
        {
          text: "Django version 5.1.4, using settings 'dashboard.settings'",
        },
      ],
    },
    {
      delayMs: 2260,
      line: [
        { text: 'Starting development server at ' },
        { text: 'http://127.0.0.1:8000/', style: 'link' },
      ],
    },
    { delayMs: 2290, line: [{ text: 'Quit the server with CONTROL-C.' }] },
  ]
}

function toStaticServerLog(): RunLogEntry[] {
  return [
    toCommand(`npx http-server ${PROJECT_PATH}`),
    {
      delayMs: 1500,
      line: [{ text: 'Starting up http-server, serving ./', style: 'success' }],
    },
    { delayMs: 1500, line: [] },
    { delayMs: 1700, line: [{ text: 'http-server version: 14.1.1' }] },
    { delayMs: 1700, line: [] },
    { delayMs: 2100, line: [{ text: 'Available on:' }] },
    {
      delayMs: 2150,
      line: [{ text: '  ' }, { text: 'http://127.0.0.1:8080', style: 'link' }],
    },
    { delayMs: 2200, line: [{ text: 'Hit CTRL-C to stop the server' }] },
  ]
}

// 맨 첫 줄의 실행 명령. 누르자마자 나온다
function toCommand(text: string): RunLogEntry {
  return { delayMs: 0, line: [{ text, style: 'command' }] }
}

// Spring Boot 로그의 시각 모양으로 바꾼다. 예) 2026-12-28T19:29:00.123+09:00
function toIsoTime(time: Date): string {
  const offsetMinutes = -time.getTimezoneOffset()
  // toISOString은 늘 UTC로 적으므로, 시차만큼 옮긴 시각을 적고 끝의 Z를 시차로 바꾼다
  const localTime = new Date(time.getTime() + offsetMinutes * 60_000)
    .toISOString()
    .slice(0, -1)
  if (offsetMinutes === 0) {
    return `${localTime}Z`
  }
  const sign = offsetMinutes > 0 ? '+' : '-'
  const hours = Math.floor(Math.abs(offsetMinutes) / 60)
  const minutes = Math.abs(offsetMinutes) % 60
  return `${localTime}${sign}${toTwoDigits(hours)}:${toTwoDigits(minutes)}`
}

function toTwoDigits(value: number): string {
  return String(value).padStart(2, '0')
}
