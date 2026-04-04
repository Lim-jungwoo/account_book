import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFlowDto } from './dto/create-flow.dto';
import { FlowAst } from './flow-ast';
import { executeFlowAst } from './flow-interpreter';
import { assertValidFlowAst } from './flow-validator';

@Injectable()
export class FlowsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const user = await this.getDemoUser();
    return this.prisma.flowRule.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const user = await this.getDemoUser();
    const flow = await this.prisma.flowRule.findFirst({
      where: {
        id,
        userId: user.id,
        deletedAt: null,
      },
    });

    if (!flow) {
      throw new NotFoundException('Flow를 찾을 수 없습니다.');
    }

    return flow;
  }

  async create(dto: CreateFlowDto) {
    assertValidFlowAst(dto.ast);
    const user = await this.getDemoUser();

    return this.prisma.flowRule.create({
      data: {
        name: dto.name,
        description: dto.description,
        active: dto.active ?? true,
        ast: dto.ast as Prisma.InputJsonValue,
        userId: user.id,
      },
    });
  }

  async evaluate(id: number, payload: Record<string, unknown>) {
    const flow = await this.findOne(id);
    const ast = flow.ast as unknown as FlowAst;
    assertValidFlowAst(ast);

    return {
      flowId: flow.id,
      flowName: flow.name,
      input: payload,
      output: executeFlowAst(ast, payload),
    };
  }

  async remove(id: number) {
    const flow = await this.findOne(id);
    return this.prisma.flowRule.update({
      where: { id: flow.id },
      data: { deletedAt: new Date() },
    });
  }

  private async getDemoUser() {
    const user = await this.prisma.user.findUnique({
      where: { email: 'demo@accountbook.dev' },
    });

    if (!user) {
      throw new NotFoundException(
        '데모 사용자가 없습니다. Prisma seed를 먼저 실행해주세요.',
      );
    }

    return user;
  }
}
