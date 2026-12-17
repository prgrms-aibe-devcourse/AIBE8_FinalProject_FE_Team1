// 뉴스처럼 보는 파일(뉴스·기술 블로그·테크 피드)을 Z로 열었을 때 배열을 어떤 언어 모양으로 쓸지 (#157).
// 폴더 구조 테마(#70)마다 파일 확장자가 달라서, 확장자에 맞는 언어 모양으로 써야 위장이 자연스럽다.
//   .js·.ts·.tsx → const 실시간_뉴스 = [ { title: "...", ... }, ]
//   .vue         → <script setup lang="ts"> 안에 위와 같은 배열
//   .java        → List<Article> 실시간_뉴스 = List.of( Article.builder().title("...")...build() );
//   .py          → 실시간_뉴스 = [ { "title": "...", ... }, ]
// 배열에 무엇을 넣을지(필드·주석 내용)는 각 도메인 파일이 정하고, 여기서는 쓰는 모양만 정한다.

// 기사 한 칸의 필드 하나 (예: { name: 'title', value: '엔비디아 실적 발표' })
export type ArticleField = {
  name: string
  value: string
}

export type NewsCodeStyle = {
  // 주석 기호 ('//' 또는 '#'). 터미널 cat이 주석 줄을 초록색으로 칠할 때도 쓴다
  commentPrefix: string
  // 배열 하나의 줄들. 기사가 없으면 빈 배열 한 줄 (const 실시간_뉴스 = [])
  toArrayLines: (variableName: string, articles: ArticleField[][]) => string[]
  // 파일 전체를 감싸는 줄 (Vue만 <script setup> 태그로 감싼다)
  wrapFile: (lines: string[]) => string[]
  // 기사 제목(title)·요약(content) 줄. 검색(Command Palette·Search·터미널 grep·head)이 이 줄만 찾는다.
  // 그룹 1은 값 앞부분('    title: '), 그룹 2는 필드 이름('title'), 그룹 3은 따옴표 안의 값
  articleTextLine: RegExp
}

// 주석 한 줄 ('// AI — 실시간 뉴스' 또는 '# AI — 실시간 뉴스')
export function toComment(style: NewsCodeStyle, text: string): string {
  return `${style.commentPrefix} ${text}`
}

// JSON.stringify로 감싸면 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다.
// JS·Java·Python 모두 큰따옴표 문자열 모양이 같아서 같이 쓴다
const toStringLiteral = (value: string) => JSON.stringify(value)

// JS·TS: 지금까지 쓰던 모양
//   const 실시간_뉴스 = [
//     {
//       title: "...",
//     },
//   ]
const JAVASCRIPT_STYLE: NewsCodeStyle = {
  commentPrefix: '//',
  toArrayLines: (variableName, articles) => {
    if (articles.length === 0) {
      return [`const ${variableName} = []`]
    }
    return [
      `const ${variableName} = [`,
      ...articles.flatMap((fields) => [
        '  {',
        ...fields.map(
          (field) => `    ${field.name}: ${toStringLiteral(field.value)},`,
        ),
        '  },',
      ]),
      ']',
    ]
  },
  wrapFile: (lines) => lines,
  articleTextLine: /^(\s*(title|content): )"((?:[^"\\]|\\.)*)"/,
}

// Vue: .vue 파일은 코드가 <script> 태그 안에 있어야 해서 JS 모양을 태그로 감싼다
const VUE_STYLE: NewsCodeStyle = {
  ...JAVASCRIPT_STYLE,
  wrapFile: (lines) => ['<script setup lang="ts">', ...lines, '</script>'],
}

// Java: Spring 코드에서 흔한 빌더 모양
//   List<Article> 실시간_뉴스 = List.of(
//       Article.builder()
//           .title("...")
//           .build(),
//       Article.builder()
//           .title("...")
//           .build()
//   );
// Java는 마지막 칸 뒤에 쉼표를 쓰지 않는다
const JAVA_STYLE: NewsCodeStyle = {
  commentPrefix: '//',
  toArrayLines: (variableName, articles) => {
    if (articles.length === 0) {
      return [`List<Article> ${variableName} = List.of();`]
    }
    return [
      `List<Article> ${variableName} = List.of(`,
      ...articles.flatMap((fields, index) => [
        '    Article.builder()',
        ...fields.map(
          (field) => `        .${field.name}(${toStringLiteral(field.value)})`,
        ),
        index === articles.length - 1
          ? '        .build()'
          : '        .build(),',
      ]),
      ');',
    ]
  },
  wrapFile: (lines) => lines,
  articleTextLine: /^(\s*\.(title|content)\()"((?:[^"\\]|\\.)*)"/,
}

// Python: 딕셔너리 리스트. 주석은 #
//   실시간_뉴스 = [
//       {
//           "title": "...",
//       },
//   ]
const PYTHON_STYLE: NewsCodeStyle = {
  commentPrefix: '#',
  toArrayLines: (variableName, articles) => {
    if (articles.length === 0) {
      return [`${variableName} = []`]
    }
    return [
      `${variableName} = [`,
      ...articles.flatMap((fields) => [
        '    {',
        ...fields.map(
          (field) =>
            `        ${toStringLiteral(field.name)}: ${toStringLiteral(field.value)},`,
        ),
        '    },',
      ]),
      ']',
    ]
  },
  wrapFile: (lines) => lines,
  articleTextLine: /^(\s*"(title|content)": )"((?:[^"\\]|\\.)*)"/,
}

const NEWS_CODE_STYLES: Record<string, NewsCodeStyle> = {
  vue: VUE_STYLE,
  java: JAVA_STYLE,
  py: PYTHON_STYLE,
}

// 파일 경로의 확장자로 배열 모양을 고른다. 표에 없는 확장자(.js·.ts·.tsx)는 JS 모양
export function toNewsCodeStyle(filePath: string): NewsCodeStyle {
  const extension = filePath.split('.').pop() ?? ''
  return NEWS_CODE_STYLES[extension] ?? JAVASCRIPT_STYLE
}
