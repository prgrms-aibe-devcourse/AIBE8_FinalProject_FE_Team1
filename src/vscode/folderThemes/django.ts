import { toDjangoDisguiseCode } from './disguiseCode/django'
import {
  toSnakeCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

// Django(Python) 프로젝트 모양. 카테고리 파일은 news/ai.py
// Python은 폴더·파일 이름에 '-'를 못 써서 tech_blog처럼 '_'를 쓴다

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'manage.py',
    content: `#!/usr/bin/env python
import os
import sys


def main():
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "dashboard.settings")
    from django.core.management import execute_from_command_line

    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    main()
`,
  },
  {
    path: 'requirements.txt',
    content: `Django==5.1.4
djangorestframework==3.15.2
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드 API (Django).

## 실행

\`\`\`bash
pip install -r requirements.txt
python manage.py runserver
\`\`\`
`,
  },
  {
    path: 'dashboard/settings.py',
    content: `from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DEBUG = True
ALLOWED_HOSTS = ["localhost"]

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "rest_framework",
    "news",
]

ROOT_URLCONF = "dashboard.urls"
LANGUAGE_CODE = "ko-kr"
TIME_ZONE = "Asia/Seoul"
`,
  },
  {
    path: 'dashboard/urls.py',
    content: `from django.urls import include, path

urlpatterns = [
    path("api/news/", include("news.urls")),
]
`,
  },
  {
    path: 'news/__init__.py',
    content: '',
  },
]

export const DJANGO_THEME: FolderStructureThemeDefinition = {
  label: 'Django (Python)',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['static', 'templates'],
  initiallyOpenFolderPaths: ['news'],
  newsFolderPath: 'news',
  toNewsFileName: (baseName) => `${toSnakeCase(baseName)}.py`,
  techBlogFolderPath: 'tech_blog',
  // 채용공고 폴더 (#229). 안에 직군 폴더와 신입(junior.md)·경력(senior.md) 파일이 있다
  jobsFolderPath: 'jobs',
  hackerNewsFilePath: 'techfeed/hackernews/hackernews.py',
  geekNewsFilePath: 'techfeed/geeknews/geeknews.py',
  techFeedKeywordsFilePath: 'techfeed/subscription/keywords.py',
  techFeedSubscribedFilePath: 'techfeed/subscription/subscribed.py',
  toDisguiseCode: toDjangoDisguiseCode,
}
