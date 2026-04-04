import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TransactionType } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async findAll(query: QueryTransactionsDto) {
    const user = await this.getDemoUser();
    const month = query.month ?? this.getCurrentMonth();
    const { startDate, endDate } = this.getMonthRange(month);

    return this.prisma.transaction.findMany({
      where: {
        userId: user.id,
        deletedAt: null,
        type: query.type,
        occurredAt: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        category: true,
      },
      orderBy: {
        occurredAt: 'desc',
      },
    });
  }

  async create(dto: CreateTransactionDto) {
    const user = await this.getDemoUser();
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });

    if (!category) {
      throw new BadRequestException('존재하지 않는 카테고리입니다.');
    }

    if (category.type !== dto.type) {
      throw new BadRequestException(
        '거래 유형과 카테고리 유형이 일치하지 않습니다.',
      );
    }

    return this.prisma.transaction.create({
      data: {
        title: dto.title,
        type: dto.type,
        amount: new Prisma.Decimal(dto.amount),
        occurredAt: new Date(dto.occurredAt),
        note: dto.note,
        userId: user.id,
        categoryId: dto.categoryId,
      },
      include: {
        category: true,
      },
    });
  }

  async getSummary(month = this.getCurrentMonth()) {
    const user = await this.getDemoUser();
    const { startDate, endDate } = this.getMonthRange(month);
    const [transactions, categories] = await Promise.all([
      this.prisma.transaction.findMany({
        where: {
          userId: user.id,
          deletedAt: null,
          occurredAt: {
            gte: startDate,
            lt: endDate,
          },
        },
        include: {
          category: true,
        },
        orderBy: {
          occurredAt: 'desc',
        },
      }),
      this.categoriesService.findAll(),
    ]);

    const income = this.sumByType(transactions, TransactionType.INCOME);
    const expense = this.sumByType(transactions, TransactionType.EXPENSE);
    const balance = income - expense;

    const categoryTotals = transactions.reduce<Record<string, number>>(
      (acc, transaction) => {
        const key = transaction.category.name;
        const value = Number(transaction.amount);
        acc[key] = (acc[key] ?? 0) + value;
        return acc;
      },
      {},
    );

    return {
      month,
      metrics: {
        income,
        expense,
        balance,
      },
      categoryBreakdown: Object.entries(categoryTotals)
        .map(([name, total]) => ({
          name,
          total,
        }))
        .sort((left, right) => right.total - left.total),
      recentTransactions: transactions.slice(0, 8),
      categories,
    };
  }

  async remove(id: number) {
    const user = await this.getDemoUser();
    const transaction = await this.prisma.transaction.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
      include: {
        category: true,
      },
    });

    if (!transaction) {
      throw new NotFoundException('삭제할 거래를 찾을 수 없습니다.');
    }

    return this.prisma.transaction.update({
      where: {
        id: transaction.id,
      },
      data: {
        deletedAt: new Date(),
      },
      include: {
        category: true,
      },
    });
  }

  private sumByType(
    transactions: Array<{ amount: Prisma.Decimal; type: TransactionType }>,
    type: TransactionType,
  ) {
    return transactions
      .filter((transaction) => transaction.type === type)
      .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  }

  private getCurrentMonth() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = `${now.getUTCMonth() + 1}`.padStart(2, '0');
    return `${year}-${month}`;
  }

  private getMonthRange(month: string) {
    const startDate = new Date(`${month}-01T00:00:00.000Z`);

    if (Number.isNaN(startDate.getTime())) {
      throw new BadRequestException('month는 YYYY-MM 형식이어야 합니다.');
    }

    const endDate = new Date(startDate);
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);

    return { startDate, endDate };
  }

  private async getDemoUser() {
    const user = await this.prisma.user.findUnique({
      where: { email: 'demo@accountbook.dev' },
    });

    if (!user) {
      throw new BadRequestException(
        '데모 사용자가 없습니다. Prisma seed를 먼저 실행해주세요.',
      );
    }

    return user;
  }
}
