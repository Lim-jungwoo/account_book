import { PrismaClient, TransactionType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { email: 'demo@accountbook.dev' },
    update: {},
    create: {
      email: 'demo@accountbook.dev',
      name: 'Demo User',
      passwordHash: 'demo-password',
    },
  });

  const categorySeeds = [
    {
      name: '월급',
      color: '#166534',
      icon: 'wallet',
      type: TransactionType.INCOME,
    },
    {
      name: '프리랜서',
      color: '#0f766e',
      icon: 'briefcase',
      type: TransactionType.INCOME,
    },
    {
      name: '식비',
      color: '#dc2626',
      icon: 'utensils',
      type: TransactionType.EXPENSE,
    },
    {
      name: '교통',
      color: '#2563eb',
      icon: 'train',
      type: TransactionType.EXPENSE,
    },
    {
      name: '생활',
      color: '#7c3aed',
      icon: 'shopping-bag',
      type: TransactionType.EXPENSE,
    },
  ];

  for (const categorySeed of categorySeeds) {
    await prisma.category.upsert({
      where: {
        userId_name_type: {
          userId: user.id,
          name: categorySeed.name,
          type: categorySeed.type,
        },
      },
      update: categorySeed,
      create: {
        ...categorySeed,
        userId: user.id,
      },
    });
  }

  const categories = await prisma.category.findMany({
    where: { userId: user.id },
  });

  const categoryByName = Object.fromEntries(
    categories.map((category) => [category.name, category]),
  );

  const transactionSeeds = [
    {
      title: '3월 급여',
      amount: 3200000,
      type: TransactionType.INCOME,
      occurredAt: new Date('2026-03-05T09:00:00.000Z'),
      categoryId: categoryByName['월급'].id,
    },
    {
      title: '점심 식사',
      amount: 12000,
      type: TransactionType.EXPENSE,
      occurredAt: new Date('2026-03-06T03:00:00.000Z'),
      categoryId: categoryByName['식비'].id,
    },
    {
      title: '지하철 충전',
      amount: 55000,
      type: TransactionType.EXPENSE,
      occurredAt: new Date('2026-03-07T00:30:00.000Z'),
      categoryId: categoryByName['교통'].id,
    },
    {
      title: '생활용품 구매',
      amount: 43000,
      type: TransactionType.EXPENSE,
      occurredAt: new Date('2026-03-08T05:00:00.000Z'),
      categoryId: categoryByName['생활'].id,
    },
  ];

  for (const transactionSeed of transactionSeeds) {
    await prisma.transaction.create({
      data: {
        ...transactionSeed,
        userId: user.id,
      },
    });
  }

  await prisma.flowRule.upsert({
    where: { id: 1 },
    update: {
      name: '야간 팀장 알림 규칙',
      description: '근무시간 외에는 기본적으로 알림을 끄고, 팀장은 예외로 다시 켭니다.',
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
      active: true,
      userId: user.id,
    },
    create: {
      name: '야간 팀장 알림 규칙',
      description: '근무시간 외에는 기본적으로 알림을 끄고, 팀장은 예외로 다시 켭니다.',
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
      active: true,
      userId: user.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
