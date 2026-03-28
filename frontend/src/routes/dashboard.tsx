import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTransaction, getDashboardData, type TransactionType } from '../lib/api';

const currency = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  maximumFractionDigits: 0,
});

const today = new Date().toISOString().slice(0, 10);
const defaultMonth = new Date().toISOString().slice(0, 7);

export function DashboardPage() {
  const [month, setMonth] = useState(defaultMonth);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [occurredAt, setOccurredAt] = useState(today);
  const [note, setNote] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const queryClient = useQueryClient();

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', month],
    queryFn: () => getDashboardData(month),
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

  const data = dashboardQuery.data;
  const expenseTotal = data?.metrics.expense ?? 0;
  const categories =
    data?.categories.filter((category) => category.type === type) ?? [];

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

  return (
    <main className="shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">NestJS + React + PostgreSQL</p>
          <h1>잔액 흐름이 바로 보이는 가계부</h1>
          <p className="hero-copy">
            수입, 지출, 카테고리 소비 패턴을 한 화면에서 관리할 수 있는
            MVP입니다. 백엔드가 아직 비어 있으면 데모 데이터로 먼저 화면을 보여줍니다.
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
              <div>
                <strong>{transaction.title}</strong>
                <p>
                  {transaction.category.name} ·{' '}
                  {new Date(transaction.occurredAt).toLocaleDateString('ko-KR')}
                </p>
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
      </section>
    </main>
  );
}
