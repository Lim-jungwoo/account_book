import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createFlow,
  createTransaction,
  deleteFlow,
  deleteTransaction,
  evaluateFlow,
  getDashboardData,
  getFlows,
  type FlowAst,
  type FlowOperator,
  type TransactionType,
} from '../lib/api';

const currency = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});

const today = new Date().toISOString().slice(0, 10);
const defaultMonth = new Date().toISOString().slice(0, 7);

type FlowConditionRow = {
  id: string;
  field: string;
  operator: FlowOperator;
  value: string;
  resultField: string;
  resultValue: string;
};

const defaultCondition = (): FlowConditionRow => ({
  id: crypto.randomUUID(),
  field: 'amount',
  operator: '>=',
  value: '100000',
  resultField: 'isLargeExpense',
  resultValue: 'true',
});

export function DashboardPage() {
  const [month, setMonth] = useState(defaultMonth);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [occurredAt, setOccurredAt] = useState(today);
  const [note, setNote] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [flowName, setFlowName] = useState('고액 지출 분류');
  const [flowDescription, setFlowDescription] = useState(
    '지출 금액이 일정 기준 이상이면 후속 처리용 플래그를 남깁니다.',
  );
  const [flowConditions, setFlowConditions] = useState<FlowConditionRow[]>([
    defaultCondition(),
  ]);
  const [selectedFlowId, setSelectedFlowId] = useState<number | ''>('');
  const [payloadText, setPayloadText] = useState(
    JSON.stringify(
      {
        amount: 120000,
        category: '식비',
        time: '근무시간외',
        position: '팀장',
      },
      null,
      2,
    ),
  );
  const [flowResult, setFlowResult] = useState<Record<string, unknown> | null>(
    null,
  );
  const [flowError, setFlowError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => getDashboardData(month),
  });

  const flowsQuery = useQuery({
    queryKey: ['flows'],
    queryFn: getFlows,
  });

  const transactionMutation = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      setTitle('');
      setAmount('');
      setNote('');
      setCategoryId('');
      await queryClient.invalidateQueries({ queryKey: ['dashboard', month] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTransaction,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dashboard', month] });
    },
  });

  const createFlowMutation = useMutation({
    mutationFn: createFlow,
    onSuccess: async (flow) => {
      setSelectedFlowId(flow.id);
      await queryClient.invalidateQueries({ queryKey: ['flows'] });
    },
  });

  const deleteFlowMutation = useMutation({
    mutationFn: deleteFlow,
    onSuccess: async () => {
      setSelectedFlowId('');
      setFlowResult(null);
      await queryClient.invalidateQueries({ queryKey: ['flows'] });
    },
  });

  const evaluateFlowMutation = useMutation({
    mutationFn: ({
      flowId,
      payload,
    }: {
      flowId: number;
      payload: Record<string, unknown>;
    }) => evaluateFlow(flowId, payload),
    onSuccess: (result) => {
      setFlowResult(result.output);
      setFlowError(null);
    },
    onError: () => {
      setFlowResult(null);
      setFlowError('Flow 실행에 실패했습니다. payload JSON 형식과 백엔드 상태를 확인해주세요.');
    },
  });

  const data = dashboardQuery.data;
  const expenseTotal = data?.metrics.expense ?? 0;
  const categories =
    data?.categories.filter((category) => category.type === type) ?? [];
  const flows = flowsQuery.data ?? [];
  const builtFlowAst = buildFlowAst(flowConditions);
  const astPreview = JSON.stringify(builtFlowAst, null, 2);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!categoryId) {
      return;
    }

    await transactionMutation.mutateAsync({
      title,
      amount: Number(amount),
      type,
      occurredAt: new Date(`${occurredAt}T09:00:00.000+09:00`).toISOString(),
      note: note || undefined,
      categoryId,
    });
  }

  async function handleDelete(id: number) {
    await deleteMutation.mutateAsync(id);
  }

  async function handleSaveFlow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFlowError(null);
    await createFlowMutation.mutateAsync({
      name: flowName,
      description: flowDescription,
      ast: builtFlowAst,
      active: true,
    });
  }

  async function handleEvaluateFlow() {
    if (!selectedFlowId) {
      setFlowError('실행할 Flow를 먼저 선택해주세요.');
      return;
    }

    try {
      const payload = JSON.parse(payloadText) as Record<string, unknown>;
      await evaluateFlowMutation.mutateAsync({
        flowId: selectedFlowId,
        payload,
      });
    } catch {
      setFlowResult(null);
      setFlowError('payload는 유효한 JSON이어야 합니다.');
    }
  }

  return (
    <main className="shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">NestJS + React + PostgreSQL</p>
          <h1>잔액 흐름과 Flow 규칙을 한 번에 다루는 가계부</h1>
          <p className="hero-copy">
            거래 관리뿐 아니라 조건식을 AST(JSON)로 저장하고, 서버에서 실행하는
            Flow Rule Engine MVP까지 포함된 화면입니다.
          </p>
        </div>
        <label className="month-picker">
          조회 월
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
        </label>
      </section>

      <section className="metrics-grid">
        <article className="metric-card">
          <span>총수입</span>
          <strong>{currency.format(data?.metrics.income ?? 0)}</strong>
        </article>
        <article className="metric-card">
          <span>총지출</span>
          <strong>{currency.format(data?.metrics.expense ?? 0)}</strong>
        </article>
        <article className="metric-card accent">
          <span>순잔액</span>
          <strong>{currency.format(data?.metrics.balance ?? 0)}</strong>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Quick Add</p>
              <h2>거래 등록</h2>
            </div>
            <span className="status-pill">
              {transactionMutation.isPending ? '저장 중' : '즉시 반영'}
            </span>
          </div>

          <form className="transaction-form" onSubmit={handleSubmit}>
            <label>
              항목명
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="예: 점심 식사"
              />
            </label>

            <div className="two-columns">
              <label>
                유형
                <select
                  value={type}
                  onChange={(event) => {
                    setType(event.target.value as TransactionType);
                    setCategoryId('');
                  }}
                >
                  <option value="EXPENSE">지출</option>
                  <option value="INCOME">수입</option>
                </select>
              </label>

              <label>
                금액
                <input
                  required
                  min="0"
                  step="100"
                  type="number"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="12000"
                />
              </label>
            </div>

            <div className="two-columns">
              <label>
                날짜
                <input
                  required
                  type="date"
                  value={occurredAt}
                  onChange={(event) => setOccurredAt(event.target.value)}
                />
              </label>

              <label>
                카테고리
                <select
                  required
                  value={categoryId}
                  onChange={(event) =>
                    setCategoryId(
                      event.target.value ? Number(event.target.value) : '',
                    )
                  }
                >
                  <option value="">선택하세요</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              메모
              <textarea
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="선택 사항"
              />
            </label>

            <button type="submit" disabled={transactionMutation.isPending}>
              거래 저장
            </button>

            {transactionMutation.isError ? (
              <p className="form-message">
                백엔드 연결 후 저장이 가능합니다. 지금은 화면만 먼저 확인할 수 있어요.
              </p>
            ) : null}
          </form>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Breakdown</p>
              <h2>카테고리 소비</h2>
            </div>
          </div>

          <div className="breakdown-list">
            {data?.categoryBreakdown.map((item) => (
              <div className="breakdown-row" key={item.name}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{currency.format(item.total)}</span>
                </div>
                <div
                  className="bar"
                  style={{
                    width: `${Math.max(
                      18,
                      ((item.total ?? 0) / Math.max(expenseTotal, 1)) * 100,
                    )}%`,
                  }}
                />
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="flow-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Flow Builder</p>
              <h2>조건식 추가</h2>
            </div>
            <span className="status-pill muted">
              UI 입력 → AST(JSON) → DB 저장
            </span>
          </div>

          <form className="transaction-form" onSubmit={handleSaveFlow}>
            <div className="two-columns">
              <label>
                Flow 이름
                <input
                  value={flowName}
                  onChange={(event) => setFlowName(event.target.value)}
                  placeholder="예: 야간 알림 규칙"
                />
              </label>

              <label>
                설명
                <input
                  value={flowDescription}
                  onChange={(event) => setFlowDescription(event.target.value)}
                  placeholder="예: 팀장 예외 처리 포함"
                />
              </label>
            </div>

            <div className="flow-conditions">
              {flowConditions.map((condition, index) => (
                <div className="flow-condition-card" key={condition.id}>
                  <div className="panel-heading compact">
                    <strong>조건 {index + 1}</strong>
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() =>
                        setFlowConditions((current) =>
                          current.filter((item) => item.id !== condition.id),
                        )
                      }
                      disabled={flowConditions.length === 1}
                    >
                      삭제
                    </button>
                  </div>

                  <div className="condition-grid">
                    <label>
                      입력 필드
                      <input
                        value={condition.field}
                        onChange={(event) =>
                          updateCondition(condition.id, 'field', event.target.value, setFlowConditions)
                        }
                        placeholder="amount"
                      />
                    </label>

                    <label>
                      연산자
                      <select
                        value={condition.operator}
                        onChange={(event) =>
                          updateCondition(
                            condition.id,
                            'operator',
                            event.target.value as FlowOperator,
                            setFlowConditions,
                          )
                        }
                      >
                        <option value="==">==</option>
                        <option value="!=">!=</option>
                        <option value=">">&gt;</option>
                        <option value=">=">&gt;=</option>
                        <option value="<">&lt;</option>
                        <option value="<=">&lt;=</option>
                      </select>
                    </label>

                    <label>
                      비교 값
                      <input
                        value={condition.value}
                        onChange={(event) =>
                          updateCondition(condition.id, 'value', event.target.value, setFlowConditions)
                        }
                        placeholder="100000"
                      />
                    </label>

                    <label>
                      결과 필드
                      <input
                        value={condition.resultField}
                        onChange={(event) =>
                          updateCondition(
                            condition.id,
                            'resultField',
                            event.target.value,
                            setFlowConditions,
                          )
                        }
                        placeholder="alert"
                      />
                    </label>

                    <label>
                      결과 값
                      <input
                        value={condition.resultValue}
                        onChange={(event) =>
                          updateCondition(
                            condition.id,
                            'resultValue',
                            event.target.value,
                            setFlowConditions,
                          )
                        }
                        placeholder="Y"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <div className="inline-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setFlowConditions((current) => [...current, defaultCondition()])
                }
              >
                조건 추가
              </button>

              <button type="submit" disabled={createFlowMutation.isPending}>
                Flow 저장
              </button>
            </div>

            <label>
              생성될 AST 미리보기
              <textarea rows={14} value={astPreview} readOnly />
            </label>

            {createFlowMutation.isError ? (
              <p className="form-message">
                Flow 저장에 실패했습니다. 백엔드와 DB 마이그레이션 상태를 확인해주세요.
              </p>
            ) : null}
          </form>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Flow Runner</p>
              <h2>저장된 Flow 실행</h2>
            </div>
          </div>

          <div className="transaction-form">
            <label>
              저장된 Flow
              <select
                value={selectedFlowId}
                onChange={(event) =>
                  setSelectedFlowId(
                    event.target.value ? Number(event.target.value) : '',
                  )
                }
              >
                <option value="">선택하세요</option>
                {flows.map((flow) => (
                  <option key={flow.id} value={flow.id}>
                    {flow.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="flow-list">
              {flows.map((flow) => (
                <article className="flow-item" key={flow.id}>
                  <div>
                    <strong>{flow.name}</strong>
                    <p>{flow.description ?? '설명 없음'}</p>
                  </div>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => deleteFlowMutation.mutate(flow.id)}
                    disabled={deleteFlowMutation.isPending}
                  >
                    삭제
                  </button>
                </article>
              ))}
            </div>

            <label>
              실행 payload(JSON)
              <textarea
                rows={14}
                value={payloadText}
                onChange={(event) => setPayloadText(event.target.value)}
              />
            </label>

            <div className="inline-actions">
              <button
                type="button"
                onClick={() => void handleEvaluateFlow()}
                disabled={evaluateFlowMutation.isPending}
              >
                Flow 실행
              </button>
            </div>

            <label>
              실행 결과
              <textarea
                rows={14}
                readOnly
                value={flowResult ? JSON.stringify(flowResult, null, 2) : ''}
                placeholder="결과가 여기 표시됩니다."
              />
            </label>

            {flowError ? <p className="form-message">{flowError}</p> : null}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Timeline</p>
            <h2>최근 거래</h2>
          </div>
          <span className="status-pill muted">
            {dashboardQuery.isFetching ? '새로고침 중' : `${data?.month ?? month} 기준`}
          </span>
        </div>

        <div className="transaction-list">
          {data?.recentTransactions.map((transaction) => (
            <article className="transaction-row" key={transaction.id}>
              <div className="transaction-main">
                <div>
                  <strong>{transaction.title}</strong>
                  <p>
                    {transaction.category.name} ·{' '}
                    {new Date(transaction.occurredAt).toLocaleDateString('ko-KR')}
                  </p>
                </div>
                <button
                  type="button"
                  className="ghost-button"
                  disabled={deleteMutation.isPending}
                  onClick={() => void handleDelete(transaction.id)}
                >
                  삭제
                </button>
              </div>
              <strong
                className={
                  transaction.type === 'INCOME' ? 'amount income' : 'amount expense'
                }
              >
                {transaction.type === 'INCOME' ? '+' : '-'}
                {currency.format(transaction.amount)}
              </strong>
            </article>
          ))}
        </div>

        {deleteMutation.isError ? (
          <p className="form-message">
            거래 삭제에 실패했습니다. 백엔드 연결 상태를 확인해주세요.
          </p>
        ) : null}
      </section>
    </main>
  );
}

function buildFlowAst(conditions: FlowConditionRow[]): FlowAst {
  return {
    type: 'BlockStatement',
    body: conditions.map((condition) => ({
      type: 'IfStatement',
      test: {
        type: 'BinaryExpression',
        operator: condition.operator,
        left: {
          type: 'Identifier',
          name: condition.field.trim() || 'value',
        },
        right: {
          type: 'Literal',
          value: parseInputValue(condition.value),
        },
      },
      consequent: {
        type: 'AssignmentExpression',
        left: {
          type: 'Identifier',
          name: condition.resultField.trim() || 'result',
        },
        right: {
          type: 'Literal',
          value: parseInputValue(condition.resultValue),
        },
      },
    })),
  };
}

function parseInputValue(value: string) {
  const trimmed = value.trim();

  if (trimmed === 'true') {
    return true;
  }

  if (trimmed === 'false') {
    return false;
  }

  if (trimmed === 'null') {
    return null;
  }

  if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
    return Number(trimmed);
  }

  return trimmed;
}

function updateCondition(
  id: string,
  key: keyof Omit<FlowConditionRow, 'id'>,
  value: string,
  setFlowConditions: Dispatch<SetStateAction<FlowConditionRow[]>>,
) {
  setFlowConditions((current) =>
    current.map((condition) =>
      condition.id === id ? { ...condition, [key]: value } : condition,
    ),
  );
}
