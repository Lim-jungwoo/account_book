# 데이터베이스 스키마 개요

**근거:** [schema.prisma](../prisma/schema.prisma) (PostgreSQL, Prisma)

## 열거형

| 이름 | 값 |
|------|-----|
| `TransactionType` | `INCOME`, `EXPENSE` |

## 테이블(모델) 요약

| 모델 | 설명 |
|------|------|
| `User` | 사용자(데모 계정 등). 카테고리·거래·예산·Flow 규칙의 소유자 |
| `Category` | 사용자별 거래 분류(이름+유형 조합은 사용자 내 유일) |
| `Transaction` | 수입/지출 거래(금액 `Decimal(12,2)`, 발생일 `occurredAt`, 소프트 삭제 `deletedAt`) |
| `Budget` | 월·(선택)카테고리별 예산 |
| `FlowRule` | 사용자별 조건식 AST(JSON), 활성 여부, 소프트 삭제 `deletedAt` |

## 연결 관계 (시각화)

아래 다이어그램은 **1:N** 위주 관계와 **외래 키 방향**을 나타냅니다.

```mermaid
erDiagram
  User {
    int id PK
    string email UK
    string name
    string passwordHash
    datetime createdAt
    datetime updatedAt
  }

  Category {
    int id PK
    string name
    string color
    string icon
    TransactionType type
    int userId FK
    datetime createdAt
    datetime updatedAt
  }

  Transaction {
    int id PK
    string title
    string note "nullable"
    decimal amount "Decimal(12,2)"
    TransactionType type
    datetime occurredAt
    int userId FK
    int categoryId FK
    datetime createdAt
    datetime updatedAt
    datetime deletedAt "nullable, soft delete"
  }

  Budget {
    int id PK
    string month
    decimal amount "Decimal(12,2)"
    int userId FK
    int categoryId FK "nullable"
    datetime createdAt
    datetime updatedAt
  }

  FlowRule {
    int id PK
    string name
    string description "nullable"
    json ast
    boolean active
    int userId FK
    datetime createdAt
    datetime updatedAt
    datetime deletedAt "nullable, soft delete"
  }

  User ||--o{ Category : "userId, onDelete Cascade"
  User ||--o{ Transaction : "userId, onDelete Cascade"
  User ||--o{ Budget : "userId, onDelete Cascade"
  User ||--o{ FlowRule : "userId, onDelete Cascade"

  Category ||--o{ Transaction : "categoryId, onDelete Restrict"
  Category ||--o{ Budget : "categoryId optional, onDelete SetNull"
```

### 관계·삭제 동작 정리

| From | To | FK | `onDelete` | 의미 |
|------|-----|-----|--------------|------|
| `Category` | `User` | `userId` | **Cascade** | 사용자 삭제 시 해당 사용자 카테고리 전부 삭제 |
| `Transaction` | `User` | `userId` | **Cascade** | 사용자 삭제 시 거래 전부 삭제 |
| `Transaction` | `Category` | `categoryId` | **Restrict** | 카테고리를 참조하는 거래가 있으면 카테고리 삭제 제한 |
| `Budget` | `User` | `userId` | **Cascade** | 사용자 삭제 시 예산 전부 삭제 |
| `Budget` | `Category` | `categoryId` (nullable) | **SetNull** | 카테고리 삭제 시 예산 행의 `categoryId`만 NULL |
| `FlowRule` | `User` | `userId` | **Cascade** | 사용자 삭제 시 Flow 규칙 전부 삭제 |

## 유니크 제약

| 모델 | 제약 | 필드 |
|------|------|------|
| `User` | 단일 유니크 | `email` |
| `Category` | 복합 유니크 | `(userId, name, type)` |
| `Budget` | 복합 유니크 | `(userId, month, categoryId)` — 동일 사용자·동일 월·동일 카테고리(또는 전체 월 단위의 NULL 카테고리) 중복 방지 |

## ASCII 관계 스케치 (미리보기용)

```
                    ┌─────────────┐
                    │    User     │
                    └──────┬──────┘
           ┌───────────────┼───────────────┬────────────────┐
           │               │               │                │
           ▼               ▼               ▼                ▼
    ┌─────────────┐ ┌─────────────┐ ┌─────────────┐  ┌─────────────┐
    │  Category   │ │ Transaction │ │   Budget    │  │  FlowRule   │
    └──────┬──────┘ └──────┬──────┘ └──────┬──────┘  └─────────────┘
           │               │               │
           │    Restrict   │    SetNull    │
           └───────────────┴───────────────┘
              (Transaction.categoryId)
              (Budget.categoryId?, optional)
```

---

*Prisma 마이그레이션 적용 후 실제 PostgreSQL 테이블명은 위 모델명과 동일(쌍따옴표로 감싼 식별자)합니다.*
