import {
  FlowAssignmentExpressionNode,
  FlowAst,
  FlowBinaryExpressionNode,
  FlowExpressionNode,
  FlowIfStatementNode,
  FlowStatementNode,
} from './flow-ast';

export function executeFlowAst(ast: FlowAst, input: Record<string, unknown>) {
  const context: Record<string, unknown> = { ...input };
  executeStatement(ast, context);
  return context;
}

function executeStatement(
  node: FlowStatementNode,
  context: Record<string, unknown>,
) {
  switch (node.type) {
    case 'BlockStatement':
      node.body.forEach((statement) => executeStatement(statement, context));
      return;
    case 'AssignmentExpression':
      executeAssignment(node, context);
      return;
    case 'IfStatement':
      executeIfStatement(node, context);
      return;
  }
}

function executeAssignment(
  node: FlowAssignmentExpressionNode,
  context: Record<string, unknown>,
) {
  context[node.left.name] = resolveExpression(node.right, context);
}

function executeIfStatement(
  node: FlowIfStatementNode,
  context: Record<string, unknown>,
) {
  if (evaluateBinaryExpression(node.test, context)) {
    executeStatement(node.consequent, context);
    return;
  }

  if (node.alternate) {
    executeStatement(node.alternate, context);
  }
}

function evaluateBinaryExpression(
  node: FlowBinaryExpressionNode,
  context: Record<string, unknown>,
) {
  const left = resolveExpression(node.left, context);
  const right = resolveExpression(node.right, context);

  switch (node.operator) {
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

function resolveExpression(
  node: FlowExpressionNode,
  context: Record<string, unknown>,
) {
  if (node.type === 'Identifier') {
    return context[node.name];
  }

  return node.value;
}
