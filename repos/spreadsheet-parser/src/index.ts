import { readFileSync } from 'node:fs';

const makeLetterArray = () => new Array(25).fill('').map((_, i) => String.fromCharCode(i + 65));

const resolveReference = (p: string, grid: string[][][], letters: string[]) => {
  const pos = refToIndex(p, letters);

  if (pos) {
    if (pos[0] !== undefined && pos[1] !== undefined) {
      const resolved = grid[pos[0]]?.[pos[1]];
      if (resolved !== undefined) {
        return resolved;
      }
    }
    return ['#ERR'];
  }

  return [p];
};

const refToIndex = (r: string, letters: string[]) => {
  if (letters.includes(r.charAt(0).toUpperCase())) {
    const tokens = r.split('');
    let foundSeparator = false;

    const alpha = [];
    while (!foundSeparator) {
      const char = tokens.shift();
      if (char && letters.includes(char)) {
        alpha.push(char);
      } else {
        if (char) {
          tokens.unshift(char);
        }
        foundSeparator = true;
      }
    }

    return [
      alpha.reduce((p, c, i) => {
        return p + letters.indexOf(c) + i * letters.length;
      }, 0),
      parseInt(tokens.join(''), 10) - 1,
    ];
  }

  return null;
};

const parseInputToGrid = (inputCsv: string) => {
  const g = inputCsv.split('\n').reduce(
    (prev, row) => {
      const parsed = row
        .trim()
        .split(',')
        .map((c) => c.trim().split(' '));

      prev.push(parsed);

      return prev;
    },
    [] as string[][][],
  );

  return g;
};

const resolveCell = (cell: string[], grid: string[][][], letters: string[]) => {
  const operators = ['+', '-', '/', '*'];

  // clone to avoid modifying ref
  const stack = [...cell];

  // work through the expression until we are left with a single result
  while (stack.length > 1) {
    // subprocess to locate first operator, e.g in cases lik 1 2 + 3 4 +, we have intermediate steps like 3 3 4 + that need to be handled
    const evalStack = [];
    let operator = '';
    while (operator === '' && stack.length > 0) {
      const n = stack.shift();
      if (n === undefined) {
        return '#ERR';
      }

      if (operator === '' && operators.includes(n)) {
        operator = n;
      } else {
        const resolved = resolveReference(n, grid, letters);
        let result = resolved[0];
        if (resolved.length > 1) {
          result = resolveCell(resolved, grid, letters);
        }
        evalStack.push(parseFloat(result || ''));
      }
    }

    if (!operators.includes(operator)) {
      return '#ERR';
    }

    const b = evalStack.pop() || NaN;
    const a = evalStack.pop() || NaN;

    let result = NaN;
    switch (operator) {
      case '+':
        result = a + b;
        break;
      case '-':
        result = a - b;
        break;
      case '/':
        result = a / b;
        break;
      case '*':
        result = a * b;
        break;
    }

    if (isNaN(result)) {
      return '#ERR';
    }

    evalStack.unshift(result);

    stack.unshift(...evalStack.map((n) => n.toString()));
  }

  const result = stack.pop();

  return result;
};

const resolveGrid = (grid: string[][][]) => {};

function parseAndResolveCsv(inputFile: string) {
  const input = readFileSync(inputFile, 'utf-8');

  const letters = makeLetterArray();
  const grid = parseInputToGrid(input);

  const resolved = resolveGrid(structuredClone(grid));

  console.log('Input Unresolved Grid:');
  console.log(grid);
  console.log('Output Resolved Grid:');
  console.log(resolved);
}

if (import.meta.main) {
  parseAndResolveCsv('data/test-1-input.csv');
}

export {
  parseInputToGrid,
  refToIndex,
  resolveCell,
  resolveReference,
  resolveGrid,
  parseAndResolveCsv,
};
