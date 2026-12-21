import {
  toBaseName,
  toPascalCase,
  type FolderStructureThemeDefinition,
  type ProjectFile,
} from './types'

// Spring Boot(Java, Gradle) 프로젝트 모양. 카테고리 파일은 src/main/java/com/dashboard/news/Ai.java
// Java는 클래스 이름이 대문자로 시작해서 파일 이름도 PascalCase로 바꾼다 (ai → Ai, bigtech → Bigtech)

const JAVA_ROOT = 'src/main/java/com/dashboard'

const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'build.gradle',
    content: `plugins {
    id 'java'
    id 'org.springframework.boot' version '3.4.1'
    id 'io.spring.dependency-management' version '1.1.7'
}

group = 'com.dashboard'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
`,
  },
  {
    path: 'settings.gradle',
    content: `rootProject.name = 'dashboard'
`,
  },
  {
    path: 'README.md',
    content: `# Dashboard

사내 지표 대시보드 API (Spring Boot).

## 실행

\`\`\`bash
./gradlew bootRun
\`\`\`
`,
  },
  {
    path: 'src/main/resources/application.yml',
    content: `spring:
  application:
    name: dashboard
  jpa:
    open-in-view: false

server:
  port: 8080
`,
  },
  {
    path: `${JAVA_ROOT}/DashboardApplication.java`,
    content: `package com.dashboard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DashboardApplication {

    public static void main(String[] args) {
        SpringApplication.run(DashboardApplication.class, args);
    }
}
`,
  },
]

// 위장 코드: 지표를 모아 주는 Spring 서비스 클래스. 패키지는 파일이 있는 폴더를 따른다
function toSpringDisguiseCode(filePath: string): string {
  const className = toPascalCase(toBaseName(filePath))
  const packageName = filePath
    .slice('src/main/java/'.length, filePath.lastIndexOf('/'))
    .replaceAll('/', '.')

  return `package ${packageName};

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dashboard.metric.Metric;
import com.dashboard.metric.MetricRepository;
import com.dashboard.metric.MetricSummary;

@Service
@Transactional(readOnly = true)
public class ${className} {

    private static final String SECTION = "${toBaseName(filePath).toLowerCase()}";

    private final MetricRepository metricRepository;

    public ${className}(MetricRepository metricRepository) {
        this.metricRepository = metricRepository;
    }

    public MetricSummary summarize() {
        List<Metric> metrics = metricRepository.findAllBySection(SECTION);
        long total = metrics.stream().mapToLong(Metric::getValue).sum();
        List<Metric> sortedMetrics = metrics.stream()
                .sorted(Comparator.comparingLong(Metric::getValue).reversed())
                .toList();
        return new MetricSummary(SECTION, total, sortedMetrics);
    }
}
`
}

export const SPRING_THEME: FolderStructureThemeDefinition = {
  label: 'Spring (Java)',
  projectFiles: PROJECT_FILES,
  emptyFolderPaths: ['gradle', 'src/test/java', `${JAVA_ROOT}/jobs`],
  initiallyOpenFolderPaths: [
    'src',
    'src/main',
    'src/main/java',
    'src/main/java/com',
    JAVA_ROOT,
    `${JAVA_ROOT}/news`,
  ],
  newsFolderPath: `${JAVA_ROOT}/news`,
  toNewsFileName: (baseName) => `${toPascalCase(baseName)}.java`,
  techBlogFolderPath: `${JAVA_ROOT}/techblog`,
  hackerNewsFilePath: `${JAVA_ROOT}/techfeed/hackernews/HackerNews.java`,
  geekNewsFilePath: `${JAVA_ROOT}/techfeed/geeknews/GeekNews.java`,
  techFeedKeywordsFilePath: `${JAVA_ROOT}/techfeed/subscribe/Keywords.java`,
  techFeedSubscribedFilePath: `${JAVA_ROOT}/techfeed/subscribe/Subscribed.java`,
  toDisguiseCode: toSpringDisguiseCode,
}
