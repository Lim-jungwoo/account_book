# Account Book

`NestJS + React + PostgreSQL` 기반 가계부 MVP 프로젝트입니다.

자세한 실행 방법은 [RUN_GUIDE.md](/Users/jungwoo/git-code/account-book/RUN_GUIDE.md)를 참고하세요.

## 구조

- `backend`: NestJS API, Prisma, PostgreSQL 스키마
- `frontend`: React + Vite 대시보드
- `docker-compose.yml`: 로컬 PostgreSQL 실행

## 시작하기

### 1. PostgreSQL 실행

```bash
docker compose up -d
```

### 2. 백엔드 환경 변수 준비

```bash
cd backend
cp .env.example .env
```

### 3. Prisma 생성 및 시드 데이터 입력

```bash
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
```

### 4. 백엔드 실행

```bash
npm run start:dev
```

### 5. 프론트엔드 실행

```bash
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

## 기본 기능

- 월별 수입/지출/잔액 요약
- 최근 거래 내역 조회
- 카테고리별 지출 비중 표시
- 거래 등록 폼
- 백엔드 미연결 시 프론트 데모 데이터 fallback

## 핵심 API

- `GET /`: 월별 요약
- `GET /transactions?month=YYYY-MM`
- `GET /transactions/summary?month=YYYY-MM`
- `POST /transactions`
- `GET /categories`
