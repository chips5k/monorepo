import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

import {
  parseInputToGrid,
  refToIndex,
  resolveCellRef,
  evaluateExpression,
  evaluateGrid,
  parseAndEvaluateCsv,
} from './index';

describe('parseInputToGrid', () => {
  it.each([
    ['abc', [[['abc']]]],
    ['a,b,c', [[['a'], ['b'], ['c']]]],
    ['a2 10 +\n5 3 /', [[['a2', '10', '+']], [['5', '3', '/']]]],
    [
      '0.12345 6 +, a1 0.4 *\n1A',
      [
        [
          ['0.12345', '6', '+'],
          ['a1', '0.4', '*'],
        ],
        [['1A']],
      ],
    ],
  ])('converts %j to %j', (input, expected) => {
    const received = parseInputToGrid(input);
    expect(received).toEqual(expected);
  });
});

describe('refToIndex', () => {
  it.each([
    {
      input: 'A2',
      expected: [1, 0],
    },
    {
      input: 'B1',
      expected: [0, 1],
    },
    {
      input: 'C2',
      expected: [1, 2],
    },
    {
      input: 'BB12',
      expected: [11, 7],
    },
  ])('converts $input to $expected [row, col]', ({ input, expected }) => {
    const result = refToIndex(['A', 'B', 'C', 'D', 'E'], input);
    expect(result).toEqual(expected);
  });
});

describe('resolveCellRef', () => {
  const grid = [
    [['10'], ['1', '2', '+']],
    [['a1'], ['7']],
  ];

  it.each([
    {
      label: 'literal passthrough',
      ref: '5',
      expected: '5',
    },
    {
      label: 'reference',
      ref: 'A1',
      expected: '10',
    },
    {
      label: 'reference to a reference',
      ref: 'A2',
      expected: '10',
    },
    {
      label: 'reference to an expression',
      ref: 'B1',
      expected: '3',
    },
    {
      label: 'out of bounds',
      ref: 'C4',
      expected: '#OOB',
    },
  ])('$label: $ref to $expected', ({ ref, expected }) => {
    expect(resolveCellRef(grid, ['A', 'B', 'C'], new Set(), ref)).toEqual(expected);
  });
});

describe('evaluateExpression', () => {
  it.each([
    {
      input: ['1', '2', '+'],
      expected: '3',
    },
    {
      input: ['1', '2', '+', '1', '+'],
      expected: '4',
    },
    {
      input: ['0.45', '0.01', '/', '2', '0.3', '*', '-'],
      expected: '44.4',
    },
  ])('evaluates rpn expressions: $input to $expected', ({ input, expected }) => {
    expect(evaluateExpression([], [], new Set(), input)).toEqual(expected);
  });

  it.each([
    {
      label: '(Reference)',
      input: ['3', 'A2', '*'],
      grid: [[['3', 'A2', '*']], [['10']]],
      expected: '30',
    },
    {
      label: '(Nested expression)',
      input: ['3', 'A2', '*'],
      grid: [
        [['3', 'A2', '*']],
        [['10', '12', '+']],
      ],
      expected: '66',
    },
    {
      label: '(Self reference)',
      input: ['3', 'A1', '*'],
      grid: [
        [['3', 'A1', '*']],
        [['10', '12', '+']],
      ],
      expected: '#REF',
    },
    {
      label: '(Circular)',
      input: ['3', 'A2', '*'],
      grid: [
        [['3', 'A2', '*']],
        [['10', 'A1', '+']],
      ],
      expected: '#REF',
    },
    {
      label: '(Out of bounds)',
      input: ['3', 'AA44', '*'],
      grid: [[['3', 'AA44', '*']]],
      expected: '#OOB',
    },
  ])(
    'evaluates rpn expressions containing cell references: $input to $expected $label',
    ({ input, expected, grid }) => {
      expect(evaluateExpression(grid, ['A', 'B', 'C', 'D', 'E'], new Set(), input)).toEqual(expected);
    },
  );
});

describe('evaluateGrid', () => {
  it('evaluates every cell in the grid', () => {
    const letters = ['A', 'B', 'C', 'D', 'E'];

    const input = [
      [['10'], ['1', '3', '+'], ['2', '3', '-']],
      [['b1', 'b2', '*'], ['a1'], ['b1', 'a2', '/', 'c1', '+']],
      [['+'], ['1', '2', '3'], ['c3']],
      [['1', '7', '/'], ['1', '10', '/'], ['a4', 'b4', '/']],
    ];

    const expected = [
      ['10', '4', '-1'],
      ['40', '10', '-0.9'],
      ['#ERR', '#ERR', '#REF'],
      ['0.14286', '0.1', '1.42857'],
    ];

    expect(evaluateGrid(letters, input)).toEqual(expected);
  });
});

describe('parseAndEvaluateCsv', () => {
  it('evaluates data/test-1-input.csv to data/test-2-output.csv', () => {
    const evaluated = parseAndEvaluateCsv(readFileSync('data/test-1-input.csv', 'utf-8'));
    const expected = parseInputToGrid(readFileSync('data/test-2-output.csv', 'utf-8')).map((row) =>
      row.map(([cell]) => cell),
    );

    expect(evaluated).toEqual(expected);
  });
});
