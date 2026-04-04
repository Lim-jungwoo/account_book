# NestJS 핵심 기능과 동작 분석

이 문서는 NestJS의 핵심 개념을 현재 프로젝트의 `backend` 구조에 연결해서 설명한다. 단순한 프레임워크 소개보다, 이 저장소에서 NestJS가 실제로 어떻게 조립되고 요청을 처리하는지 이해하는 데 초점을 둔다.

## 1. NestJS의 핵심 철학

NestJS는 Node.js 서버 애플리케이션을 구조적으로 만들기 위한 프레임워크다. TypeScript, 데코레이터, 의존성 주입(Dependency Injection, DI), 모듈 분리를 중심으로 다음 목표를 달성한다.

- 기능을 모듈 단위로 분리해 유지보수성을 높인다.
- 컨트롤러와 서비스의 책임을 분리해 비즈니스 로직을 재사용 가능하게 만든다.
- 의존성 주입으로 객체 생성과 연결을 프레임워크가 관리하게 하여 테스트와 확장을 쉽게 만든다.
- 파이프, 가드, 인터셉터, 예외 필터 같은 공통 레이어를 통해 요청 처리 전후 로직을 일관되게 다룬다.

NestJS는 내부적으로 Express 또는 Fastify 같은 HTTP 서버 위에서 동작하지만, 상위 추상화를 제공해 애플리케이션 구조를 더 명확하게 만든다.

## 2. 이 프로젝트에서의 시작점

애플리케이션의 시작점은 [`backend/src/main.ts`](/Users/jungwoo/git-code/account-book/backend/src/main.ts)이다.

```ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  await app.listen(process.env.PORT ?? 3000);
}
```

여기서 일어나는 핵심 동작은 다음과 같다.

- `NestFactory.create(AppModule)`가 루트 모듈을 기준으로 애플리케이션 컨테이너를 생성한다.
- `enableCors()`로 프런트엔드와의 브라우저 통신 정책을 설정한다.
- `useGlobalPipes(new ValidationPipe(...))`로 모든 요청에 대해 DTO 검증과 타입 변환을 공통 적용한다.
- `listen()`으로 HTTP 서버를 열어 실제 요청을 받기 시작한다.

즉 `main.ts`는 단순 실행 파일이 아니라, 애플리케이션 전역 정책을 부트스트랩하는 진입점이다.

## 3. 모듈 시스템

NestJS에서 모듈은 기능 묶음의 경계다. 현재 루트 모듈은 [`backend/src/app.module.ts`](/Users/jungwoo/git-code/account-book/backend/src/app.module.ts)이며 다음 요소를 조립한다.

- `ConfigModule.forRoot({ isGlobal: true })`
- `PrismaModule`
- `CategoriesModule`
- `FlowsModule`
- `TransactionsModule`
- `AppController`
- `AppService`

이 구조의 의미는 다음과 같다.

- `AppModule`은 전체 애플리케이션의 조립 지점이다.
- 각 도메인 기능은 별도 모듈로 분리된다.
- 모듈은 자신이 제공하는 컨트롤러, 프로바이더, 내보낼(export) 서비스를 선언한다.

예를 들어 [`backend/src/transactions/transactions.module.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.module.ts)는 다음 역할을 가진다.

- `TransactionsController`를 등록해 라우트를 노출한다.
- `TransactionsService`를 등록해 비즈니스 로직을 제공한다.
- `CategoriesModule`을 가져와 카테고리 관련 기능을 함께 사용한다.
- `TransactionsService`를 `exports`에 넣어 다른 모듈도 주입받을 수 있게 한다.

NestJS의 모듈 시스템은 "파일 정리" 수준이 아니라, 의존성 공개 범위와 기능 결합도를 제어하는 단위라는 점이 중요하다.

## 4. 컨트롤러와 서비스의 역할 분리

NestJS의 가장 기본적인 구조는 컨트롤러와 서비스 분리다.

### 컨트롤러

컨트롤러는 HTTP 요청을 받는 진입점이다. [`backend/src/transactions/transactions.controller.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.controller.ts)에서는 다음이 보인다.

- `@Controller('transactions')`로 기본 라우트 경로를 지정한다.
- `@Get()`, `@Post()`, `@Delete(':id')`로 HTTP 메서드별 핸들러를 정의한다.
- `@Query()`, `@Body()`, `@Param()`으로 요청 데이터를 추출한다.
- 실질적인 업무 처리는 `TransactionsService`에 위임한다.

즉 컨트롤러의 책임은 "요청 해석과 서비스 호출"에 가깝다.

### 서비스

서비스는 비즈니스 로직을 담당한다. [`backend/src/transactions/transactions.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.service.ts)에서는 다음이 수행된다.

- 월 범위 계산
- 거래 목록 조회
- 거래 생성
- 월별 통계 계산
- 삭제 전 존재 여부 확인
- 예외 발생 처리

이렇게 분리하면 HTTP 계층과 도메인 로직이 섞이지 않아서 테스트와 재사용이 쉬워진다.

## 5. 의존성 주입(DI)과 프로바이더

NestJS 핵심 기능 중 가장 중요한 하나가 의존성 주입이다. 서비스나 컨트롤러는 필요한 객체를 직접 `new`로 만들지 않고 생성자에서 주입받는다.

예를 들어 [`backend/src/transactions/transactions.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.service.ts)에서는:

```ts
constructor(
  private readonly prisma: PrismaService,
  private readonly categoriesService: CategoriesService,
) {}
```

이 코드는 다음 뜻을 가진다.

- `TransactionsService`는 `PrismaService`와 `CategoriesService`에 의존한다.
- 객체 생성은 개발자가 직접 하지 않는다.
- NestJS 컨테이너가 모듈 메타데이터를 보고 적절한 인스턴스를 주입한다.

이 구조의 장점은 다음과 같다.

- 클래스 간 결합도가 낮아진다.
- 테스트 시 mock 객체로 교체하기 쉽다.
- 공통 서비스의 생명주기를 중앙에서 관리할 수 있다.

### 프로바이더

NestJS에서 `@Injectable()`이 붙은 서비스는 대표적인 프로바이더다. 현재 프로젝트에서는 다음이 여기에 해당한다.

- [`backend/src/transactions/transactions.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.service.ts)
- [`backend/src/categories/categories.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/categories/categories.service.ts)
- [`backend/src/prisma/prisma.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/prisma/prisma.service.ts)

특히 [`backend/src/prisma/prisma.module.ts`](/Users/jungwoo/git-code/account-book/backend/src/prisma/prisma.module.ts)는 `@Global()` 모듈로 선언되어 있어서 `PrismaService`를 애플리케이션 전반에서 쉽게 주입할 수 있다.

## 6. 요청이 처리되는 실제 흐름

이 프로젝트에서 `DELETE /transactions/:id` 요청이 들어온다고 가정하면, 대략 다음 순서로 동작한다.

1. HTTP 요청이 Nest 애플리케이션으로 들어온다.
2. `TransactionsController.remove()`가 라우트 규칙에 따라 선택된다.
3. `@Param('id', ParseIntPipe)`가 실행되어 `id`를 숫자로 변환한다.
4. 전역 `ValidationPipe`가 바인딩 가능한 입력을 정리하고 필요한 타입 변환을 적용한다.
5. 컨트롤러가 `transactionsService.remove(id)`를 호출한다.
6. 서비스가 `PrismaService`를 사용해 DB에서 거래를 조회한다.
7. 거래가 없으면 `NotFoundException`을 던진다.
8. 있으면 Prisma로 삭제를 수행하고 결과를 반환한다.
9. NestJS가 반환값을 HTTP 응답으로 직렬화해 클라이언트에 보낸다.

이 흐름에서 중요한 포인트는 다음과 같다.

- 라우팅은 컨트롤러 데코레이터가 담당한다.
- 입력 변환과 검증은 파이프가 담당한다.
- 업무 규칙과 데이터 액세스는 서비스가 담당한다.
- 예외는 서비스 내부에서 던져도 NestJS가 HTTP 응답으로 변환한다.

## 7. 파이프(Pipe)의 역할

현재 프로젝트에서 가장 눈에 띄는 NestJS 기능은 파이프다.

### 전역 `ValidationPipe`

[`backend/src/main.ts`](/Users/jungwoo/git-code/account-book/backend/src/main.ts)의 전역 `ValidationPipe` 설정은 다음 효과를 가진다.

- `whitelist: true`
  - DTO에 정의되지 않은 필드를 제거한다.
- `transform: true`
  - 문자열 기반 요청 값을 DTO 타입에 맞게 변환한다.
- `enableImplicitConversion: true`
  - 명시적 변환기 없이도 기본 타입 변환을 시도한다.

이 설정은 DTO 중심 설계를 강제하고, 컨트롤러 안에서 수동 파싱 코드를 줄여 준다.

### 매개변수 단위 `ParseIntPipe`

[`backend/src/transactions/transactions.controller.ts`](/Users/jungwoo/git-code/account-book/backend/src/transactions/transactions.controller.ts)에서:

```ts
@Delete(':id')
remove(@Param('id', ParseIntPipe) id: number) {
  return this.transactionsService.remove(id);
}
```

여기서는 `id`가 문자열로 들어와도 NestJS가 숫자로 파싱한다. 변환에 실패하면 컨트롤러 로직으로 들어가기 전에 400 계열 오류가 발생한다.

즉 파이프는 "검증과 변환을 요청 경계에서 처리하는 장치"라고 볼 수 있다.

## 8. 예외 처리 방식

서비스 코드에는 `BadRequestException`, `NotFoundException`이 사용된다. 예를 들어:

- 카테고리가 없을 때 `BadRequestException`
- 거래 유형이 카테고리 유형과 다를 때 `BadRequestException`
- 삭제 대상 거래가 없을 때 `NotFoundException`

NestJS는 이러한 예외를 잡아 적절한 HTTP 상태 코드와 JSON 응답으로 바꿔 준다. 덕분에 서비스 레이어는 도메인 오류를 명확히 표현할 수 있고, 컨트롤러에서 일일이 응답 포맷을 조작할 필요가 줄어든다.

## 9. 생명주기와 인프라 초기화

[`backend/src/prisma/prisma.service.ts`](/Users/jungwoo/git-code/account-book/backend/src/prisma/prisma.service.ts)는 `OnModuleInit`을 구현한다.

```ts
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }
}
```

이 구조는 NestJS 생명주기 훅을 활용한 예다.

- 모듈 초기화 시점에 Prisma DB 연결을 시작한다.
- 데이터베이스 연결 책임을 서비스 내부에 캡슐화한다.
- 다른 서비스는 DB 연결 로직을 몰라도 `PrismaService`만 주입받아 사용할 수 있다.

이는 NestJS가 단순 HTTP 라우터가 아니라, 애플리케이션 초기화와 인프라 수명주기도 관리하는 프레임워크라는 점을 보여 준다.

## 10. 이 프로젝트에 비추어 본 NestJS의 장점

현재 `account-book` 백엔드에서 NestJS를 쓰는 장점은 비교적 분명하다.

- `transactions`, `categories`, `flows`, `prisma`로 관심사가 분리되어 있다.
- DTO, 파이프, 예외를 통해 요청 경계가 명확하다.
- Prisma 같은 인프라 서비스가 DI로 통합되어 있다.
- 기능이 늘어나도 새 모듈, 서비스, 컨트롤러를 같은 규칙으로 확장하기 쉽다.
- 테스트 시 컨트롤러와 서비스를 분리해 다루기 좋다.

특히 장부 앱처럼 도메인 규칙, 조회 API, 집계 로직, 입력 검증이 함께 필요한 서버에서는 NestJS의 구조적 이점이 잘 드러난다.

## 11. 앞으로 확장할 때 유용한 NestJS 기능

현재 코드에는 아직 크게 드러나지 않지만, NestJS에서 자주 함께 쓰이는 핵심 기능은 다음과 같다.

- 가드(Guards)
  - 인증, 권한 검사에 사용
- 인터셉터(Interceptors)
  - 응답 가공, 로깅, 성능 측정, 캐싱에 사용
- 예외 필터(Exception Filters)
  - 에러 응답 형식을 전역 표준으로 통일할 때 유용
- 커스텀 파이프
  - 날짜, 통화, 도메인 규칙 기반 입력 검증을 공통화할 수 있음
- 미들웨어
  - 요청 전처리, 추적 ID 주입 등에 사용

이 프로젝트가 커질수록 이러한 레이어를 도입해 공통 관심사를 더 깔끔하게 분리할 수 있다.

## 12. 핵심 요약

NestJS의 핵심 기능과 동작은 다음 한 줄로 정리할 수 있다.

"모듈 기반 구조, 의존성 주입, 데코레이터 중심 선언형 API, 요청 파이프라인 추상화를 통해 서버 애플리케이션을 예측 가능하게 만드는 프레임워크"

현재 이 저장소에서는 그 특성이 다음 형태로 드러난다.

- `AppModule`이 전체 기능을 조립한다.
- 각 도메인은 모듈 단위로 분리된다.
- 컨트롤러는 HTTP 요청을 받고 서비스를 호출한다.
- 서비스는 비즈니스 로직과 DB 접근을 수행한다.
- 전역 `ValidationPipe`와 `ParseIntPipe`가 입력 경계 품질을 보장한다.
- `PrismaService`는 Nest 생명주기와 DI를 이용해 인프라를 캡슐화한다.

결과적으로 NestJS는 단순히 "Node.js에서 클래스 문법으로 API를 짜는 도구"가 아니라, 애플리케이션 구조를 강제해 복잡성을 제어하는 프레임워크로 동작한다.

## 참고

- Context7 `NestJS` 문서 ID: `/nestjs/docs.nestjs.com`
- 공식 개념 참조 범위: Overview, Controllers, Providers, Pipes 관련 문서
