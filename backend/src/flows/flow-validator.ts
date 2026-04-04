import { BadRequestException } from '@nestjs/common';
import {
  FlowAst,
  FlowBinaryExpressionNode,
  FlowExpressionNode,
  FlowStatementNode,
} from './flow-ast';

const operators = new Set(['==', '!=', '>', '>=', '<', '<=']);

export function assertValidFlowAst(ast: unknown): asserts ast is FlowAst {
  if (
    !ast ||
    typeof ast !== 'object' ||
    (ast as { type?: string }).type !== 'BlockStatement'
  ) {
    throw new BadRequestException('AST 루트는 BlockStatement여야 합니다.');
  }

  validateStatement(ast as FlowStatementNode);
}

function validateStatement(node: FlowStatementNode) {
  switch (node.type) {
    case 'BlockStatement':
      if (!Array.isArray(node.body)) {
        throw new BadRequestException(
          'BlockStatement.body는 배열이어야 합니다.',
        );
      }
      node.body.forEach(validateStatement);
      return;
    case 'AssignmentExpression':
      validateIdentifier(node.left);
      validateExpression(node.right);
      return;
    case 'IfStatement':
      validateBinaryExpression(node.test);
      validateStatement(node.consequent);
      if (node.alternate) {
        validateStatement(node.alternate);
      }
      return;
    default:
      throw new BadRequestException(
        `지원하지 않는 AST 노드입니다: ${(node as { type: string }).type}`,
      );
  }
}

function validateBinaryExpression(node: FlowBinaryExpressionNode) {
  if (node.type !== 'BinaryExpression') {
    throw new BadRequestException(
      'IfStatement.test는 BinaryExpression이어야 합니다.',
    );
  }

  if (!operators.has(node.operator)) {
    throw new BadRequestException(
      `지원하지 않는 연산자입니다: ${node.operator}`,
    );
  }

  validateExpression(node.left);
  validateExpression(node.right);
}

function validateIdentifier(node: FlowExpressionNode) {
  if (node.type !== 'Identifier' || !node.name?.trim()) {
    throw new BadRequestException('Identifier는 유효한 name을 가져야 합니다.');
  }
}

function validateExpression(node: FlowExpressionNode) {
  if (node.type === 'Identifier') {
    validateIdentifier(node);
    return;
  }

  if (node.type !== 'Literal') {
    throw new BadRequestException(
      `지원하지 않는 표현식 노드입니다: ${(node as { type: string }).type}`,
    );
  }
}
