import { fallbackData } from './fallback-data';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export type TransactionType = 'INCOME' | 'EXPENSE';
export type FlowOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';

export type Category = {
  id: number;
  name: string;
  color: string;
  icon: string;
  type: TransactionType;
};

export type Transaction = {
  id: number;
  title: string;
  amount: number;
  type: TransactionType;
  occurredAt: string;
  note: string | null;
  category: Category;
};

export type DashboardData = {
  month: string;
  metrics: {
    income: number;
    expense: number;
    balance: number;
  };
  categoryBreakdown: Array<{
    name: string;
    total: number;
  }>;
  recentTransactions: Transaction[];
  categories: Category[];
};

export type CreateTransactionInput = {
  title: string;
  amount: number;
  type: TransactionType;
  occurredAt: string;
  note?: string;
  categoryId: number;
};

export type FlowExpressionNode =
  | { type: 'Identifier'; name: string }
  | { type: 'Literal'; value: string | number | boolean | null };

export type FlowAst = {
  type: 'BlockStatement';
  body: FlowStatementNode[];
};

export type FlowStatementNode =
  | {
      type: 'IfStatement';
      test: {
        type: 'BinaryExpression';
        operator: FlowOperator;
        left: FlowExpressionNode;
        right: FlowExpressionNode;
      };
      consequent: FlowStatementNode;
      alternate?: FlowStatementNode;
    }
  | {
      type: 'AssignmentExpression';
      left: { type: 'Identifier'; name: string };
      right: FlowExpressionNode;
    }
  | FlowAst;

export type FlowRule = {
  id: number;
  name: string;
  description: string | null;
  ast: FlowAst;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  userId: number;
};

export type CreateFlowInput = {
  name: string;
  description?: string;
  ast: FlowAst;
  active?: boolean;
};

export type EvaluateFlowResult = {
  flowId: number;
  flowName: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
};

const fallbackFlows: FlowRule[] = [
  {
    id: 1,
    name: '야간 팀장 알림 규칙',
    description: '근무시간 외에는 알림을 끄고, 팀장은 다시 켭니다.',
    active: true,
    createdAt: '2026-03-28T10:00:00.000Z',
    updatedAt: '2026-03-28T10:00:00.000Z',
    userId: 1,
    ast: {
      type: 'BlockStatement',
      body: [
        {
          type: 'IfStatement',
          test: {
            type: 'BinaryExpression',
            operator: '==',
            left: { type: 'Identifier', name: 'id' },
            right: { type: 'Literal', value: 'minju' },
          },
          consequent: {
            type: 'AssignmentExpression',
            left: { type: 'Identifier', name: 'alert' },
            right: { type: 'Literal', value: 'Y' },
          },
        },
        {
          type: 'IfStatement',
          test: {
            type: 'BinaryExpression',
            operator: '==',
            left: { type: 'Identifier', name: 'time' },
            right: { type: 'Literal', value: '근무시간외' },
          },
          consequent: {
            type: 'BlockStatement',
            body: [
              {
                type: 'AssignmentExpression',
                left: { type: 'Identifier', name: 'alert' },
                right: { type: 'Literal', value: 'N' },
              },
              {
                type: 'IfStatement',
                test: {
                  type: 'BinaryExpression',
                  operator: '==',
                  left: { type: 'Identifier', name: 'position' },
                  right: { type: 'Literal', value: '팀장' },
                },
                consequent: {
                  type: 'AssignmentExpression',
                  left: { type: 'Identifier', name: 'alert' },
                  right: { type: 'Literal', value: 'Y' },
                },
              },
            ],
          },
        },
      ],
    },
  },
];

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function getDashboardData(month: string): Promise<DashboardData> {
  try {
    return await fetchJson<DashboardData>(`/transactions/summary?month=${month}`);
  } catch {
    return fallbackData;
  }
}

export async function createTransaction(input: CreateTransactionInput) {
  return fetchJson<Transaction>('/transactions', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteTransaction(id: number) {
  return fetchJson<Transaction>(`/transactions/${id}`, {
    method: 'DELETE',
  });
}

export async function getFlows() {
  try {
    return await fetchJson<FlowRule[]>('/flows');
  } catch {
    return fallbackFlows;
  }
}

export async function createFlow(input: CreateFlowInput) {
  return fetchJson<FlowRule>('/flows', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function deleteFlow(id: number) {
  return fetchJson<FlowRule>(`/flows/${id}`, {
    method: 'DELETE',
  });
}

export async function evaluateFlow(id: number, payload: Record<string, unknown>) {
  try {
    return await fetchJson<EvaluateFlowResult>(`/flows/${id}/evaluate`, {
      method: 'POST',
      body: JSON.stringify({ payload }),
    });
  } catch {
    const flow = fallbackFlows.find((item) => item.id === id);

    if (!flow) {
      throw new Error('Flow not found');
    }

    return {
      flowId: flow.id,
      flowName: flow.name,
      input: payload,
      output: executeLocalAst(flow.ast, payload),
    };
  }
}

function executeLocalAst(ast: FlowAst, input: Record<string, unknown>) {
  const context: Record<string, unknown> = { ...input };
  ast.body.forEach((node) => executeLocalNode(node, context));
  return context;
}

function executeLocalNode(
  node: FlowStatementNode,
  context: Record<string, unknown>,
) {
  if (node.type === 'BlockStatement') {
    node.body.forEach((child) => executeLocalNode(child, context));
    return;
  }

  if (node.type === 'AssignmentExpression') {
    context[node.left.name] = resolveLocalValue(node.right, context);
    return;
  }

  const left = resolveLocalValue(node.test.left, context);
  const right = resolveLocalValue(node.test.right, context);
  const matched = compareLocalValue(node.test.operator, left, right);

  if (matched) {
    executeLocalNode(node.consequent, context);
    return;
  }

  if (node.alternate) {
    executeLocalNode(node.alternate, context);
  }
}

function resolveLocalValue(
  node: FlowExpressionNode,
  context: Record<string, unknown>,
) {
  if (node.type === 'Identifier') {
    return context[node.name];
  }

  return node.value;
}

function compareLocalValue(
  operator: FlowOperator,
  left: unknown,
  right: unknown,
) {
  switch (operator) {
    case '==':
      return left == right;
    case '!=':
      return left != right;
    case '>':
      return Number(left) > Number(right);
    case '>=':
      return Number(left) >= Number(right);
    case '<':
      return Number(left) < Number(right);
    case '<=':
      return Number(left) <= Number(right);
  }
}
