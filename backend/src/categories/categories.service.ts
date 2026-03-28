import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const user = await this.prisma.user.findUnique({
      where: { email: 'demo@accountbook.dev' },
    });

    if (!user) {
      return [];
    }

    return this.prisma.category.findMany({
      where: {
        userId: user.id,
      },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
    });
  }
}
