export type FlowPrimitive = string | number | boolean | null;

export type FlowIdentifierNode = {
  type: 'Identifier';
  name: string;
};

export type FlowLiteralNode = {
  type: 'Literal';
  value: FlowPrimitive;
};

export type FlowExpressionNode = FlowIdentifierNode | FlowLiteralNode;

export type FlowBinaryOperator = '==' | '!=' | '>' | '>=' | '<' | '<=';

export type FlowBinaryExpressionNode = {
  type: 'BinaryExpression';
  operator: FlowBinaryOperator;
  left: FlowExpressionNode;
  right: FlowExpressionNode;
};

export type FlowAssignmentExpressionNode = {
  type: 'AssignmentExpression';
  left: FlowIdentifierNode;
  right: FlowExpressionNode;
};

export type FlowIfStatementNode = {
  type: 'IfStatement';
  test: FlowBinaryExpressionNode;
  consequent: FlowStatementNode;
  alternate?: FlowStatementNode;
};

export type FlowBlockStatementNode = {
  type: 'BlockStatement';
  body: FlowStatementNode[];
};

export type FlowStatementNode =
  | FlowAssignmentExpressionNode
  | FlowIfStatementNode
  | FlowBlockStatementNode;

export type FlowAst = FlowBlockStatementNode;
