# 할 일과 목표

할 일을 주간 목표와 1년 목표에 연결해 관리하는 개인용 웹 앱입니다. 요구사항은 [docs/PRD.md](docs/PRD.md)에 있습니다.

- **1년 목표**: 제목과 설명을 적고, 연결된 주간 목표를 한눈에 봅니다.
- **주간 계획**: 주간 목표(최대 5개), 요일별 할 일, 메모를 관리합니다. 한 주는 한국 시간으로 월요일에 시작합니다.
- **대시보드**: 할 일을 드래그해 상태를 바꾸면 주간 진행률이 바로 갱신됩니다.

Next.js(App Router, API Routes), TypeScript, MongoDB, Better Auth, Tailwind CSS로 만들었습니다.

## 로컬에서 실행하기

Node.js 22 이상이 필요합니다. MongoDB는 따로 설치하지 않아도 됩니다.

```bash
npm install
npm run dev:local
```

<http://localhost:3000>을 열고 회원가입하면 됩니다. 처음 실행할 때 MongoDB 실행 파일을 내려받습니다. 데이터는 `.local-db` 폴더에 남고, 이 폴더를 지우면 초기화됩니다. 비밀번호 재설정 링크는 메일 대신 터미널에 출력됩니다.

### 다른 MongoDB에 연결하기

1. `.env.example`을 `.env`로 복사하고 값을 채웁니다.
2. `npm run db:indexes`로 인덱스를 만듭니다. 여러 번 실행해도 됩니다.
3. `npm run dev`를 실행합니다.

트랜잭션을 쓰므로 MongoDB는 replica set이어야 합니다. Atlas는 기본으로 지원합니다.

## 환경 변수

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| `MONGODB_URI` | 예 | 연결 주소. 경로 부분이 DB 이름입니다. |
| `BETTER_AUTH_SECRET` | 예 | 세션 서명에 쓰는 32자 이상의 무작위 값 |
| `BETTER_AUTH_URL` | 예 | 앱의 주소. 예: `https://example.com` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | 아니요 | GitHub 로그인. 비워 두면 버튼이 나타나지 않습니다. |
| `SMTP_URL` | 운영 모드 | 메일 서버 주소. 예: `smtps://USER:PASSWORD@smtp.example.com` |
| `EMAIL_FROM` | 운영 모드 | 보내는 사람 주소 |

## 검사와 테스트

```bash
npm run lint
npm run typecheck
npm test            # 단위 테스트, 메모리 MongoDB를 쓰는 통합 테스트
npm run test:e2e    # 브라우저 테스트. 처음에는 npx playwright install chromium 필요
```

## 배포하기 (MongoDB Atlas, Vercel)

1. Atlas에서 클러스터를 만들고, 앱 전용 DB에 읽기·쓰기 권한만 있는 사용자를 추가합니다.
2. Vercel의 접속 IP는 고정되지 않으므로 Atlas의 Network Access에서 `0.0.0.0/0`을 허용합니다. DB 비밀번호는 길고 무작위여야 합니다.
3. 운영용 DB에 인덱스를 만듭니다. 개발 서버가 운영 DB에 연결되지 않도록 `.env`는 바꾸지 말고 이 명령에만 주소를 넘깁니다.
   - PowerShell: `$env:MONGODB_URI="운영용 주소"; npm run db:indexes; Remove-Item Env:MONGODB_URI`
   - bash: `MONGODB_URI="운영용 주소" npm run db:indexes`
4. 저장소를 Vercel에 연결하고 위의 환경 변수를 모두 등록한 뒤 배포합니다.
5. 회원가입과 비밀번호 재설정 메일 수신을 확인합니다.

GitHub 로그인을 쓰려면 GitHub OAuth 앱의 callback URL을 `{BETTER_AUTH_URL}/api/auth/callback/github`로 등록하세요. 이메일로 이미 가입한 주소는 GitHub로 로그인할 수 없습니다. 이메일 소유를 확인하지 않은 계정에 GitHub를 연결하면 계정을 빼앗길 수 있기 때문입니다.

운영 모드(`npm start`, Vercel)에서 필수 환경 변수가 하나라도 없으면 서버가 시작할 때 오류를 냅니다.

로그인 시도 제한은 `X-Forwarded-For` 헤더의 주소를 기준으로 합니다. Vercel이 아닌 곳에 직접 배포한다면 이 헤더를 덮어쓰는 프록시 뒤에 두세요.

## 구조

```text
src/app/api/       API Routes. 출처·세션 확인과 오류 응답은 src/server/api-handler.ts가 맡습니다.
src/app/           화면
src/features/      기능별 컴포넌트
src/lib/           서버와 브라우저가 함께 쓰는 타입, 입력 검증, 주차·진행률 계산
src/server/        DB, 인증, 메일
src/server/repositories/   DB 접근. 모든 쿼리에 userId 조건이 들어갑니다.
```
