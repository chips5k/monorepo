import { describe, it, expect } from 'vitest';

import {
  parseInputToGrid,
  refToIndex,
  resolveReference,
  resolveCell,
  resolveGrid,
  parseAndResolveCsv,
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
      expected: [0, 1],
    },
    {
      input: 'B1',
      expected: [1, 0],
    },
    {
      input: 'C2',
      expected: [2, 1],
    },
    {
      input: 'BB12',
      expected: [7, 11],
    },
  ])('converts $input to $expected', ({ input, expected }) => {
    const result = refToIndex(input, ['A', 'B', 'C', 'D', 'E']);
    expect(result).toEqual(expected);
  });
});

describe('resolveReference', () => {
  it('passes', () => {
    expect(1).toEqual(1);
  });
});

describe('resolveCell', () => {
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
      expected: '-44.4',
    },
  ])('resolves standard rpn expressions: $input to $expected', ({ input, expected }) => {
    expect(resolveCell(input, [], [])).toEqual(expected);
  });

  it.each([
    {
      input: ['3', 'A2', '*'],
      grid: [[['3', 'A2', '*'], ['10']]],
      expected: '30',
    },
    {
      input: ['3', 'A2', '*'],
      grid: [
        [
          ['3', 'A2', '*'],
          ['10', '12', '+'],
        ],
      ],
      expected: '66',
    },
    {
      label: '(Recursive)',
      input: ['3', 'A2', '*'],
      grid: [
        [
          ['3', 'A2', '*'],
          ['10', 'A1', '+'],
        ],
      ],
      expected: '#REF',
    },
    {
      label: '(Recursive)',
      input: ['3', 'A1', '*'],
      grid: [
        [
          ['3', 'A1', '*'],
          ['10', '12', '+'],
        ],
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
    'resolves rpn expressions containing cell references: $input to $expected $label',
    ({ input, expected, grid }) => {
      expect(resolveCell(input, grid, ['A', 'B', 'C', 'D', 'E'])).toEqual(expected);
    },
  );
});

describe('resolveGrid', () => {
  it('passes', () => {
    expect(1).toEqual(1);
  });
});

describe('parseAndResolveCsv', () => {
  it('passes', () => {
    expect(1).toEqual(1);
  });
});
