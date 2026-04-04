# React 핵심 기능과 동작 분석

이 문서는 React의 핵심 개념을 현재 프로젝트의 `frontend` 코드에 연결해서 설명한다. 단순 API 목록보다, 이 저장소에서 React가 어떤 방식으로 화면을 만들고 상태 변화에 따라 어떻게 다시 렌더링되는지 이해하는 데 초점을 둔다.

## 1. React의 핵심 철학

React는 사용자 인터페이스를 컴포넌트 단위로 구성하는 라이브러리다. 핵심 아이디어는 다음과 같다.

- UI를 재사용 가능한 컴포넌트로 나눈다.
- 현재 상태(state)로부터 화면을 선언적으로 계산한다.
- 상태가 바뀌면 필요한 화면을 다시 렌더링한다.
- 데이터는 위에서 아래로 흐르는 단방향 데이터 흐름을 따른다.

즉 React는 "DOM을 직접 조작하는 방식"보다 "현재 상태가 이렇다면 화면은 이렇게 생겨야 한다"는 선언형 모델을 택한다.

## 2. 이 프로젝트에서의 React 시작점

프런트엔드의 진입점은 [`frontend/src/main.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/main.tsx)이다.

```tsx
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
```

여기서 핵심 동작은 다음과 같다.

- `createRoot(...).render(...)`가 React 애플리케이션을 브라우저 DOM에 마운트한다.
- `StrictMode`는 개발 중 잠재적 문제를 더 빨리 드러내기 위한 검사 레이어다.
- `QueryClientProvider`는 `react-query` 캐시와 서버 상태 관리 기능을 하위 컴포넌트에 공급한다.
- `BrowserRouter`는 URL 기반 라우팅 문맥을 하위 컴포넌트에 공급한다.

즉 `main.tsx`는 단순 렌더 호출이 아니라, React 앱 전체가 의존하는 전역 컨텍스트를 감싸는 조립 지점이다.

## 3. 컴포넌트 기반 구조

React의 가장 기본 단위는 컴포넌트다. 현재 프로젝트에서는:

- [`frontend/src/App.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/App.tsx)
- [`frontend/src/routes/dashboard.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/routes/dashboard.tsx)

가 핵심 컴포넌트 역할을 한다.

[`frontend/src/App.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/App.tsx)는 라우트 분기 전용 컴포넌트다.

- `/` 경로에서는 `DashboardPage`를 렌더링한다.
- 정의되지 않은 경로는 `<Navigate to="/" replace />`로 홈으로 보낸다.

즉 `App`은 화면 자체보다 "어떤 화면을 보여줄지"를 결정하는 상위 조립기 역할을 한다.

[`frontend/src/routes/dashboard.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/routes/dashboard.tsx)의 `DashboardPage`는 실제 UI와 상태를 대부분 담고 있는 메인 페이지 컴포넌트다.

## 4. JSX와 선언형 UI

React 컴포넌트는 JSX를 반환한다. JSX는 HTML처럼 보이지만 실제로는 JavaScript 안에서 UI 구조를 선언하는 문법이다.

예를 들어 `DashboardPage`는:

- 대시보드 헤더
- 월 선택 UI
- 요약 카드
- 거래 등록 폼
- 카테고리 소비 분석
- Flow Builder UI

를 모두 하나의 JSX 트리로 표현한다.

중요한 점은 React에서 UI가 "명령형으로 조립"되지 않는다는 것이다. 예를 들어:

- `transactionMutation.isPending`이면 버튼 상태나 상태 텍스트가 바뀐다.
- `data?.metrics.balance` 값이 바뀌면 카드에 보이는 숫자가 바뀐다.
- `flowConditions.map(...)` 결과에 따라 조건 입력 블록 개수가 달라진다.

즉 개발자는 DOM 조작 코드를 쓰는 대신, "현재 데이터에 대응하는 화면 모양"을 JSX로 선언한다.

## 5. 상태(state)와 재렌더링

React 핵심 기능 중 가장 중요한 하나는 상태 관리다. `DashboardPage`는 많은 `useState`를 사용한다.

예를 들면:

- `month`
- `title`
- `amount`
- `type`
- `occurredAt`
- `note`
- `categoryId`
- `flowConditions`
- `selectedFlowId`
- `payloadText`
- `flowResult`
- `flowError`

이 값들은 모두 "렌더링에 영향을 주는 반응형 값"이다. React는 이런 상태가 바뀌면 컴포넌트를 다시 실행하고, 새로운 JSX 결과를 이전 결과와 비교해 필요한 화면만 갱신한다.

예를 들어:

- `setMonth(...)`가 호출되면 `DashboardPage`가 다시 렌더링된다.
- 다시 렌더링된 결과에서 `useQuery({ queryKey: ['dashboard', month] })`의 키가 달라진다.
- 그에 따라 다른 월의 대시보드 데이터를 불러오는 흐름이 이어진다.

이 점이 중요하다. React에서 상태는 단순 변수 저장소가 아니라, UI를 다시 계산하게 만드는 트리거다.

## 6. 이벤트 처리 방식

React는 DOM 이벤트를 JSX 속성으로 연결한다. 현재 코드에서는:

- `onChange`
- `onSubmit`
- `onClick`

이 자주 사용된다.

예를 들어 거래 등록 폼에서는:

- 입력창 `onChange`가 `setTitle`, `setAmount`, `setNote` 등을 호출한다.
- 폼 `onSubmit`이 `handleSubmit`을 실행한다.

`handleSubmit` 안에서는:

1. `event.preventDefault()`로 기본 폼 전송을 막는다.
2. 현재 state 값을 읽는다.
3. 필요한 데이터를 가공한다.
4. `transactionMutation.mutateAsync(...)`를 호출한다.

이 구조는 React의 전형적인 이벤트 처리 방식이다. 사용자의 입력이 이벤트를 만들고, 이벤트 핸들러가 상태나 비동기 작업을 업데이트하며, 그 결과 UI가 다시 렌더링된다.

## 7. 데이터 흐름과 파생 값

React는 단방향 데이터 흐름을 따른다. 이 프로젝트에서는 `DashboardPage` 내부 state와 query 결과에서 여러 파생 값이 계산된다.

예를 들어:

- `const data = dashboardQuery.data`
- `const expenseTotal = data?.metrics.expense ?? 0`
- `const categories = data?.categories.filter((category) => category.type === type) ?? []`
- `const flows = flowsQuery.data ?? []`
- `const builtFlowAst = buildFlowAst(flowConditions)`

이 값들은 별도 상태로 저장하지 않고, 현재 state와 query 결과에서 즉시 계산된다. 이런 방식은 React에서 매우 중요하다.

- 원본 상태를 최소화한다.
- 계산 가능한 값은 파생 값으로 둔다.
- 여러 상태가 서로 어긋나는 문제를 줄인다.

즉 React에서 좋은 상태 설계는 "모든 걸 state에 넣는 것"이 아니라 "정말 변하는 원본 값만 state에 두는 것"에 가깝다.

## 8. React에서의 렌더링 동작

React 컴포넌트는 상태가 바뀔 때마다 다시 호출된다. 하지만 이는 곧바로 DOM 전체를 무식하게 다시 그린다는 뜻은 아니다.

개념적으로는 다음 순서로 이해할 수 있다.

1. state 또는 props가 변한다.
2. React가 컴포넌트를 다시 실행한다.
3. 새로운 JSX 트리를 만든다.
4. 이전 결과와 비교한다.
5. 실제 DOM에는 필요한 부분만 반영한다.

현재 프로젝트에서 `flowConditions` 배열에 새 조건을 추가하면:

- `setFlowConditions(...)`가 호출된다.
- `DashboardPage`가 다시 렌더링된다.
- `flowConditions.map(...)` 결과가 하나 더 생긴다.
- React는 새 카드 하나가 추가된 DOM 변경만 반영한다.

이것이 React의 선언형 렌더링 모델이 실제로 동작하는 방식이다.

## 9. 폼 입력과 제어 컴포넌트

현재 프로젝트의 대부분 입력 UI는 제어 컴포넌트(controlled component) 방식이다.

예를 들어:

```tsx
<input
  value={title}
  onChange={(event) => setTitle(event.target.value)}
/>
```

이 방식의 의미는 다음과 같다.

- 입력창의 현재 값은 React state가 진짜 원본이다.
- 사용자가 입력하면 `onChange`가 state를 갱신한다.
- 갱신된 state가 다시 `value`로 주입된다.

이 접근은 코드가 조금 길어질 수 있지만, 폼 상태를 React가 일관되게 통제할 수 있다는 장점이 있다.

## 10. 서버 상태와 React Query

이 프로젝트는 로컬 UI 상태만 React로 관리하지 않고, 서버 상태는 `@tanstack/react-query`에 맡긴다.

`DashboardPage`에는:

- `useQuery`로 대시보드 데이터와 Flow 목록 조회
- `useMutation`으로 거래 생성/삭제, Flow 생성/삭제/실행

이 들어 있다.

예를 들어:

```tsx
const dashboardQuery = useQuery({
  queryKey: ['dashboard', month],
  queryFn: () => getDashboardData(month),
});
```

이 구조는 다음 의미를 가진다.

- `month`가 바뀌면 query key도 바뀐다.
- React Query는 해당 키의 데이터를 캐싱하고 관리한다.
- 로딩 상태, 에러 상태, 성공 데이터를 훅 결과로 제공한다.

또 mutation 성공 후:

```tsx
await queryClient.invalidateQueries({ queryKey: ['dashboard', month] });
```

를 호출해 관련 데이터를 다시 불러오도록 만든다. 즉 React는 UI와 로컬 상태 계산을 담당하고, React Query는 서버 데이터 동기화를 담당하는 구조다.

## 11. API 계층 분리

React 컴포넌트가 직접 `fetch`를 호출하지 않고, [`frontend/src/lib/api.ts`](/Users/jungwoo/git-code/account-book/frontend/src/lib/api.ts)에 API 접근 로직을 분리해 둔 점도 중요하다.

여기에는 다음이 모여 있다.

- API URL 결정
- `fetchJson` 공통 처리
- 대시보드 조회 함수
- 거래 생성/삭제 함수
- Flow 조회/생성/삭제/실행 함수
- fallback 데이터 처리

이 설계의 장점은 다음과 같다.

- 화면 컴포넌트가 네트워크 세부 구현에서 분리된다.
- API 함수 재사용이 쉬워진다.
- 테스트나 추후 교체가 쉬워진다.

React 관점에서 보면 컴포넌트는 "무엇을 보여줄지"에 집중하고, API 모듈은 "어떻게 데이터를 가져올지"를 담당한다.

## 12. 라우팅 구조

이 프로젝트는 [`frontend/src/main.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/main.tsx)에서 `BrowserRouter`를 쓰고, [`frontend/src/App.tsx`](/Users/jungwoo/git-code/account-book/frontend/src/App.tsx)에서 `Routes`와 `Route`를 사용한다.

즉 React 자체는 라우팅 기능을 내장하지 않지만, `react-router-dom`이 React 컴포넌트 모델 위에서 URL 상태를 해석해 적절한 컴포넌트를 렌더링하게 만든다.

현재 구조는 단순하다.

- `/` -> `DashboardPage`
- 그 외 경로 -> `/` 리다이렉트

앞으로 페이지가 늘어나면 같은 방식으로 화면을 확장할 수 있다.

## 13. 이 프로젝트에서 React가 실제로 잘 드러나는 지점

현재 `account-book` 프런트엔드에서 React의 장점이 드러나는 부분은 다음과 같다.

- 거래 폼, 요약 카드, Flow Builder가 하나의 상태 기반 화면으로 연결되어 있다.
- 입력값이 바뀌면 UI가 자연스럽게 다시 계산된다.
- 월 변경 시 query key 기반으로 데이터 조회가 자동 분기된다.
- 조건 배열을 `map`으로 렌더링해 동적인 UI 구성이 쉽다.
- 서버 상태와 로컬 상태가 역할별로 분리되어 있다.

특히 Flow Builder처럼 반복 가능한 폼 블록, 미리보기 JSON, 실행 결과 상태를 동시에 다루는 화면은 React의 선언형 모델과 잘 맞는다.

## 14. React 관점에서 보는 현재 구조의 특징

현재 `DashboardPage`는 기능이 많아 단일 컴포넌트에 로직이 상당히 집중되어 있다. 이것은 MVP 단계에서는 빠르게 진행하기 좋은 구조지만, 기능이 더 늘어나면 다음과 같은 분리가 유용해질 수 있다.

- `QuickAddForm`
- `MetricsSection`
- `CategoryBreakdown`
- `FlowBuilder`
- `FlowEvaluator`

또는 커스텀 훅으로:

- `useDashboardData`
- `useTransactionForm`
- `useFlowBuilder`

같은 분리도 가능하다.

즉 현재 구조는 React의 기본 원리를 잘 보여 주지만, 규모가 커지면 컴포넌트 분해와 훅 추출로 더 읽기 쉽게 만들 여지가 있다.

## 15. 핵심 요약

React의 핵심 기능과 동작은 다음 한 줄로 요약할 수 있다.

"상태와 props로부터 UI를 선언적으로 계산하고, 변화가 생기면 컴포넌트를 다시 실행해 필요한 화면만 갱신하는 라이브러리"

현재 이 저장소에서는 그 특성이 다음 형태로 드러난다.

- `main.tsx`가 React 루트와 전역 Provider를 조립한다.
- `App.tsx`가 라우팅 진입점을 담당한다.
- `DashboardPage`가 상태 기반 화면 계산의 중심이다.
- `useState`가 로컬 UI 상태를 관리한다.
- `useQuery`와 `useMutation`이 서버 상태를 관리한다.
- JSX와 배열 `map` 렌더링으로 동적 UI가 구성된다.
- 이벤트 핸들러가 상태 변경과 비동기 작업을 연결한다.

결과적으로 React는 이 프로젝트에서 단순 템플릿 엔진이 아니라, 상태 변화와 네트워크 결과를 화면 구조에 연결하는 핵심 실행 모델로 동작한다.

## 참고

- Context7 `React` 문서 ID: `/reactjs/react.dev`
- 공식 개념 참조 범위: components, props, state, rendering, event handling, data flow 관련 문서
