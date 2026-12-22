import type { QuizItem } from './quiz'

// 포트 번호 퀴즈 문제. answer: 기본 포트, label: 서비스 이름, hint: 무엇인지 한 줄.
// 문제는 "포트 → 서비스"와 "서비스 → 포트"를 섞어 낸다
export const PORT_ITEMS: QuizItem[] = [
  { answer: '20', label: 'FTP (데이터)', hint: '파일 전송의 데이터 통로' },
  { answer: '21', label: 'FTP (제어)', hint: '파일 전송 명령' },
  { answer: '22', label: 'SSH', hint: '원격 접속' },
  { answer: '23', label: 'Telnet', hint: '암호화 없는 옛 원격 접속' },
  { answer: '25', label: 'SMTP', hint: '메일 보내기' },
  { answer: '53', label: 'DNS', hint: '도메인 → IP' },
  { answer: '80', label: 'HTTP', hint: '웹' },
  { answer: '110', label: 'POP3', hint: '메일 받기 (내려받기)' },
  { answer: '143', label: 'IMAP', hint: '메일 받기 (서버에 두고)' },
  { answer: '443', label: 'HTTPS', hint: 'TLS 위의 웹' },
  { answer: '1521', label: 'Oracle DB', hint: '오라클 리스너' },
  { answer: '3000', label: 'Node.js 개발 서버', hint: 'Express·Next.js 기본' },
  { answer: '3306', label: 'MySQL', hint: '관계형 DB' },
  { answer: '5173', label: 'Vite 개발 서버', hint: '이 화면의 개발 서버' },
  { answer: '5432', label: 'PostgreSQL', hint: '관계형 DB' },
  { answer: '5672', label: 'RabbitMQ', hint: 'AMQP 메시지 큐' },
  { answer: '6379', label: 'Redis', hint: '메모리 키-값 저장소' },
  { answer: '8080', label: 'Spring Boot·Tomcat', hint: '자바 웹 서버 기본' },
  { answer: '9092', label: 'Kafka', hint: '이벤트 스트리밍 브로커' },
  { answer: '9200', label: 'Elasticsearch', hint: '검색 엔진 REST' },
  { answer: '11434', label: 'Ollama', hint: '로컬 LLM 서버' },
  { answer: '27017', label: 'MongoDB', hint: '문서형 DB' },
]
