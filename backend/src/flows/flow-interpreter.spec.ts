import { executeFlowAst } from './flow-interpreter';

describe('executeFlowAst', () => {
  it('should execute nested if statements and assignments', () => {
    const ast = {
      type: 'BlockStatement',
      body: [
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
    } as const;

    expect(
      executeFlowAst(ast, {
        time: '근무시간외',
        position: '팀장',
      }),
    ).toEqual({
      time: '근무시간외',
      position: '팀장',
      alert: 'Y',
    });
  });
});
