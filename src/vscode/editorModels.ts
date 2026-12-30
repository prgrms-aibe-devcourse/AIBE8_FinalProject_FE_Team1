import * as monaco from 'monaco-editor'

// @monaco-editor/react는 path 하나에 Monaco 모델(파일 내용) 하나를 만든다
function findFileModel(path: string) {
  return monaco.editor.getModel(monaco.Uri.parse(path))
}

// 저장하지 않고 탭을 닫으면 에디터 내용을 마지막 저장본으로 되돌린다
export function restoreFileContent(path: string, savedContent: string) {
  findFileModel(path)?.setValue(savedContent)
}

// 탐색기에서 이름을 바꾸면 내용을 새 경로의 모델로 옮긴다 (폴더라면 안의 파일까지)
export function moveFileContents(path: string, newPath: string) {
  // 한글 경로가 %EC... 로 바뀌지 않도록 인코딩하지 않은 문자열로 비교한다
  const oldPrefix = monaco.Uri.parse(path).toString(true)
  monaco.editor.getModels().forEach((model) => {
    const uri = model.uri.toString(true)
    if (uri !== oldPrefix && !uri.startsWith(`${oldPrefix}/`)) {
      return
    }
    const movedPath = newPath + uri.slice(oldPrefix.length)
    monaco.editor.createModel(
      model.getValue(),
      model.getLanguageId(),
      monaco.Uri.parse(movedPath),
    )
    model.dispose()
  })
}

// 키워드 파일을 고칠 수 있게 연 모델의 경로 (#349). 원래 경로 앞에 로그아웃 횟수를 붙인다.
// 로그아웃하면 경로가 달라져 Monaco가 모델을 새로 만든다. 글을 되돌리기만 하면 실행 취소로 앞 계정의 글이 돌아온다
const KEYWORD_MODEL_SCHEME = 'keyword-edit-'

export function toKeywordModelPath(path: string, signOutCount: number) {
  return `${KEYWORD_MODEL_SCHEME}${signOutCount}://${path}`
}

// 로그아웃하기 전의 키워드 파일 모델을 지운다. 남겨 두면 앞 계정의 단어가 다른 파일의 자동 완성에 나온다
export function disposeOldKeywordModels(signOutCount: number) {
  monaco.editor
    .getModels()
    .filter(
      ({ uri }) =>
        uri.scheme.startsWith(KEYWORD_MODEL_SCHEME) &&
        uri.scheme !== `${KEYWORD_MODEL_SCHEME}${signOutCount}`,
    )
    .forEach((model) => model.dispose())
}
