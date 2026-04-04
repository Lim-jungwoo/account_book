# Account Book 실행 가이드

이 문서는 현재 프로젝트를 로컬에서 실행하고, Docker와 Prisma를 사용하고, 테스트를 수행하는 방법을 정리한 문서입니다.

## 1. 백엔드 / 프론트 실행 방법

프로젝트는 다음 구조로 나뉘어 있습니다.

- `backend`: NestJS API 서버
- `frontend`: React + Vite 웹 앱
- `docker-compose.yml`: PostgreSQL 로컬 실행용

### 사전 준비

다음 도구가 설치되어 있어야 합니다.

- Node.js 22+
- npm
- Docker Desktop 또는 Docker Engine

### 1-1. PostgreSQL 먼저 실행

루트 폴더에서 PostgreSQL 컨테이너를 먼저 띄웁니다.

```bash
cd /Users/jungwoo/git-code/account-book
docker compose up -d
```

### 1-2. 백엔드 실행

백엔드 폴더로 이동해서 환경변수를 준비하고 Prisma를 초기화한 뒤 서버를 실행합니다.

```bash
cd /Users/jungwoo/git-code/account-book/backend
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run start:dev
```

백엔드 기본 정보:

- 실행 주소: `http://localhost:3000`
- CORS 허용 프론트 주소: `http://localhost:5173`
- 진입점: [backend/src/main.ts](/Users/jungwoo/git-code/account-book/backend/src/main.ts)

현재 주요 API:

- `GET /`
- `GET /categories`
- `GET /transactions`
- `GET /transactions/summary?month=YYYY-MM`
- `POST /transactions`

### 1-3. 프론트 실행

다른 터미널에서 프론트엔드를 실행합니다.

```bash
cd /Users/jungwoo/git-code/account-book/frontend
cp .env.example .env
npm run dev
```

프론트 기본 정보:

- 실행 주소: `http://localhost:5173`
- API 기본 주소: `http://localhost:3000`
- 진입점: [frontend/src/main.tsx](/Users/jungwoo/git-code/account-book/frontend/src/main.tsx)
- 메인 화면: [frontend/src/routes/dashboard.tsx](/Users/jungwoo/git-code/account-book/frontend/src/routes/dashboard.tsx)

### 1-4. 실행 순서 요약

권장 순서는 아래와 같습니다.

1. 루트에서 `docker compose up -d`
2. `backend`에서 `.env` 준비
3. `backend`에서 Prisma 초기화
4. `backend`에서 `npm run start:dev`
5. `frontend`에서 `.env` 준비
6. `frontend`에서 `npm run dev`

## 2. Docker 사용 방법

현재 Docker는 PostgreSQL 데이터베이스만 담당합니다. 앱 서버는 Docker 컨테이너로 실행하지 않고, 로컬 Node 프로세스로 실행합니다.

설정 파일:

- [docker-compose.yml](/Users/jungwoo/git-code/account-book/docker-compose.yml)

현재 구성:

- 서비스명: `postgres`
- 이미지: `postgres:16`
- 컨테이너명: `account-book-postgres`
- DB 이름: `account_book`
- 관리(슈퍼유저): `postgres` / `postgres` (마이그레이션용 `DIRECT_URL`)
- 애플리케이션: `jungwoo` / `jungwoo` (런타임·시드·Prisma Client용 `DATABASE_URL`, DELETE 권한 없음)
- 초기화 SQL: [docker/postgres/init/01-create-app-user.sql](/Users/jungwoo/git-code/account-book/docker/postgres/init/01-create-app-user.sql) (`docker-entrypoint-initdb.d`에 마운트, **새 볼륨**일 때만 자동 실행)
- 포트: `5432`
- 볼륨: `postgres-data`

이미 만들어 둔 DB 볼륨을 쓰는 경우에는 `jungwoo` 역할이 없을 수 있습니다. 그때는 Postgres에 `postgres`로 접속한 뒤 [backend/scripts/grant-jungwoo-privileges.sql](/Users/jungwoo/git-code/account-book/backend/scripts/grant-jungwoo-privileges.sql)을 실행하세요.

### 자주 쓰는 명령

컨테이너 시작:

```bash
docker compose up -d
```

실행 상태 확인:

```bash
docker compose ps
```

로그 확인:

```bash
docker compose logs postgres
```

컨테이너 중지:

```bash
docker compose down
```

데이터까지 완전히 삭제:

```bash
docker compose down -v
```

주의:

- `docker compose down`은 컨테이너만 내립니다.
- `docker compose down -v`는 PostgreSQL 데이터 볼륨까지 삭제하므로 DB 데이터가 초기화됩니다.

## 3. Prisma 사용 방법

Prisma는 현재 프로젝트에서 다음 역할을 합니다.

- PostgreSQL 스키마 정의
- DB 마이그레이션 관리
- TypeScript용 Prisma Client 생성
- 초기 데모 데이터 입력

관련 파일:

- 스키마: [backend/prisma/schema.prisma](/Users/jungwoo/git-code/account-book/backend/prisma/schema.prisma)
- 시드 데이터: [backend/prisma/seed.ts](/Users/jungwoo/git-code/account-book/backend/prisma/seed.ts)
- Prisma 서비스: [backend/src/prisma/prisma.service.ts](/Users/jungwoo/git-code/account-book/backend/src/prisma/prisma.service.ts)
- npm 스크립트: [backend/package.json](/Users/jungwoo/git-code/account-book/backend/package.json)

### 3-1. 현재 스키마 구조

현재 정의된 주요 모델은 다음과 같습니다.

- `User`
- `Category`
- `Transaction`
- `Budget`

거래 유형은 enum `TransactionType`으로 관리합니다.

- `INCOME`
- `EXPENSE`

### 3-2. Prisma 기본 명령

백엔드 폴더에서 실행합니다.

Prisma Client 생성:

```bash
cd /Users/jungwoo/git-code/account-book/backend
npm run prisma:generate
```

마이그레이션 생성 및 DB 반영:

```bash
npm run prisma:migrate -- --name init
```

시드 데이터 입력:

```bash
npm run prisma:seed
```

### 3-3. Schema 관리 방법

스키마 변경은 아래 순서로 관리하는 것을 권장합니다.

1. [backend/prisma/schema.prisma](/Users/jungwoo/git-code/account-book/backend/prisma/schema.prisma) 수정
2. 변경 내용을 반영하는 마이그레이션 생성
3. Prisma Client 재생성
4. 필요하면 시드 데이터 갱신

예시:

```bash
cd /Users/jungwoo/git-code/account-book/backend
npm run prisma:migrate -- --name add_budget_table
npm run prisma:generate
```

실무적으로는 다음 기준으로 보면 됩니다.

- `schema.prisma`: DB 구조의 원본 정의
- `prisma migrate`: DB 실제 구조 변경 이력 생성 및 반영
- `prisma generate`: 코드에서 사용할 Prisma Client 재생성
- `seed.ts`: 개발용 초기 데이터 생성

### 3-4. 새로운 컬럼/테이블 추가 시 흐름

예를 들어 `Transaction`에 새 필드를 추가하고 싶다면:

1. `schema.prisma`에서 모델 수정
2. `npm run prisma:migrate -- --name add_transaction_memo`
3. `npm run prisma:generate`
4. NestJS 서비스/DTO 수정
5. 필요하면 시드 데이터 수정

### 3-5. 환경 변수

Prisma는 아래 환경 변수를 사용합니다.

- [backend/.env.example](/Users/jungwoo/git-code/account-book/backend/.env.example)

기본값:

```env
DATABASE_URL="postgresql://jungwoo:jungwoo@localhost:5432/account_book?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/account_book?schema=public"
PORT=3000
FRONTEND_URL="http://localhost:5173"
```

## 4. 테스트 실행 방법

현재 테스트는 백엔드 기준으로 구성되어 있습니다.

관련 파일:

- 단위 테스트: [backend/src/app.controller.spec.ts](/Users/jungwoo/git-code/account-book/backend/src/app.controller.spec.ts)
- e2e 테스트: [backend/test/app.e2e-spec.ts](/Users/jungwoo/git-code/account-book/backend/test/app.e2e-spec.ts)
- e2e 설정: [backend/test/jest-e2e.json](/Users/jungwoo/git-code/account-book/backend/test/jest-e2e.json)

프론트는 아직 테스트 러너가 추가되지 않았고, 현재는 빌드 검증 중심입니다.

### 4-1. 단위 테스트 실행

```bash
cd /Users/jungwoo/git-code/account-book/backend
npm test
```

watch 모드:

```bash
npm run test:watch
```

coverage:

```bash
npm run test:cov
```

### 4-2. e2e 테스트 실행

```bash
cd /Users/jungwoo/git-code/account-book/backend
npm run test:e2e
```

### 4-3. 테스트가 어떻게 진행되는지

현재 테스트는 크게 두 종류입니다.

단위 테스트:

- 컨트롤러가 기대한 데이터를 반환하는지 확인합니다.
- 실제 DB를 직접 붙이지 않고, 필요한 서비스는 mock으로 대체합니다.
- 빠르게 로직 계약이 유지되는지 확인하는 용도입니다.

e2e 테스트:

- Nest 애플리케이션을 테스트용으로 띄운 뒤 HTTP 요청을 보냅니다.
- `supertest`로 `GET /` 같은 엔드포인트를 호출합니다.
- 라우팅, 컨트롤러, 응답 형식이 실제 HTTP 레벨에서 잘 연결되는지 확인합니다.

현재 e2e 테스트 특징:

- 실제 PostgreSQL을 붙이는 통합 테스트는 아닙니다.
- `TransactionsService`는 테스트 더블로 대체되어 있습니다.
- 즉, 현재는 "HTTP 레이어와 응답 계약"을 검증하는 e2e에 가깝습니다.

### 4-4. 프론트 검증 방법

프론트는 현재 별도 테스트 코드가 없으므로 다음 명령으로 타입 체크와 프로덕션 빌드를 확인합니다.

```bash
cd /Users/jungwoo/git-code/account-book/frontend
npm run build
```

이 명령은 아래를 함께 검증합니다.

- TypeScript 타입 오류
- React 코드 번들 가능 여부
- Vite 프로덕션 빌드 성공 여부

## 빠른 시작 명령 모음

### 처음 세팅할 때

```bash
cd /Users/jungwoo/git-code/account-book
docker compose up -d

cd backend
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run start:dev
```

새 터미널:

```bash
cd /Users/jungwoo/git-code/account-book/frontend
cp .env.example .env
npm run dev
```

### 자주 쓰는 개발 명령

백엔드:

```bash
cd /Users/jungwoo/git-code/account-book/backend
npm run start:dev
npm test
npm run test:e2e
```

프론트:

```bash
cd /Users/jungwoo/git-code/account-book/frontend
npm run dev
npm run build
```
