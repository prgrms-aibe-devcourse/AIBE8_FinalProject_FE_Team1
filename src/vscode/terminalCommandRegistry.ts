import { newsCommand } from '../domains/news/newsCommands'
import {
  FILE_COMMAND_USAGE,
  isFileCommand,
  runFileCommand,
} from './fileCommands'
import {
  failure,
  success,
  type CommandContext,
  type CommandResult,
  type TerminalCommand,
} from './terminalCommand'
import { getCommandHelp, getHelp, type UsageGroup } from './terminalHelp'

// 새 도메인 명령어는 자기 도메인 폴더에 만들고 여기에 한 줄 추가한다
const TERMINAL_COMMANDS: TerminalCommand[] = [newsCommand]

const BUILT_IN_USAGE = [
  {
    syntax: 'help [명령어]',
    description: '명령어 목록, 명령어 하나의 사용법',
    example: 'help grep',
  },
  { syntax: 'clear', description: '화면 지우기', example: 'clear' },
]

// help가 묶어서 보여 주는 순서: 파일 → 도메인 명령어 → 기타
const USAGE_GROUPS: UsageGroup[] = [
  { name: '파일', usage: FILE_COMMAND_USAGE },
  ...TERMINAL_COMMANDS.map(({ groupName, usage }) => ({
    name: groupName,
    usage,
  })),
  { name: '기타', usage: BUILT_IN_USAGE },
]

const HELP_HINT = '\x1b[2mType "help" to see commands.\x1b[0m'

// 진짜 쉘을 실행하지 않고, 등록된 명령어만 해석한다
export async function runTerminalCommand(
  input: string,
  context: CommandContext,
): Promise<CommandResult> {
  const [name = '', ...args] = input.trim().split(/\s+/)

  if (name === '') {
    return success([])
  }
  if (name === 'clear') {
    return { lines: [], shouldClear: true, isError: false }
  }
  if (name === 'help') {
    const [commandName] = args
    if (commandName === undefined) {
      return success(getHelp(USAGE_GROUPS))
    }
    const commandHelp = getCommandHelp(USAGE_GROUPS, commandName)
    if (commandHelp.length === 0) {
      return {
        ...failure(`help: no help for '${commandName}'`),
        lines: [`help: no help for '${commandName}'`, HELP_HINT],
      }
    }
    return success(commandHelp)
  }
  // cd·ls·cat은 탐색기와 같은 폴더 구조를 쓰는 기본 명령어다 (와이어프레임 P-05a)
  // cat은 남은 기사를 서버에서 더 받으므로, 실패해도 터미널이 멈추지 않게 실패 결과로 보여준다
  if (isFileCommand(name)) {
    try {
      return await runFileCommand(
        name,
        args,
        context.currentDirectory,
        context.fileSystem,
      )
    } catch {
      return failure(
        `${name}: 파일을 불러오지 못했습니다. 잠시 후 다시 시도하세요.`,
      )
    }
  }

  const command = TERMINAL_COMMANDS.find((command) => command.name === name)
  if (command === undefined) {
    return {
      ...failure(`zsh: command not found: ${name}`),
      lines: [`zsh: command not found: ${name}`, HELP_HINT],
    }
  }
  // 서버 요청이 실패해도 터미널이 멈추지 않게 실패 결과로 보여준다
  try {
    return await command.run(args, context)
  } catch {
    return failure(
      `${name}: 명령을 실행하지 못했습니다. 잠시 후 다시 시도하세요.`,
    )
  }
}
