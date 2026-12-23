import { useEffect, useState } from 'react'
import {
  getJobPostingFile,
  getJobStacks,
  type JobRegionSection,
} from '../../api/job'
import { toErrorMessage } from '../../api/client'
import type { JobFile } from './jobFiles'

type JobPostingFileState = {
  // 지역 구역 목록. 받기 전에는 undefined
  regions: JobRegionSection[] | undefined
  // 필터 창의 기술스택 칩
  stacks: string[]
  errorMessage: string | undefined
}

// 채용공고 파일 하나의 공고와 기술스택 목록을 받는다. 파일을 바꾸면 다시 받는다
export function useJobPostingFile({
  category,
  career,
}: JobFile): JobPostingFileState {
  const [state, setState] = useState<JobPostingFileState>({
    regions: undefined,
    stacks: [],
    errorMessage: undefined,
  })

  // [React] useEffect + [category, career]: 다른 채용공고 파일을 열 때마다 그 파일의 공고를 받는다.
  // 늦게 온 앞 파일의 응답이 지금 파일을 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    let isCurrent = true
    Promise.all([getJobPostingFile(category, career), getJobStacks()])
      .then(([file, stacks]) => {
        if (isCurrent) {
          setState({ regions: file.regions, stacks, errorMessage: undefined })
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            regions: [],
            stacks: [],
            errorMessage: toErrorMessage(error),
          })
        }
      })
    return () => {
      isCurrent = false
    }
  }, [category, career])

  return state
}
