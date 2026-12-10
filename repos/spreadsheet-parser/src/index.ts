import { readFileSync } from 'node:fs';

const makeLetterArray = () => new Array(26).fill('').map((_, i) => String.fromCharCode(i + 65));

const resolveCellRef = (
  grid: string[][][],
  letters: string[],
  pendingReferences: Set<string>,
  ref: string,
): string => {
  const pos = refToIndex(letters, ref);

  if (!pos) {
    return ref;
  }

  const cell = grid[pos[0]]?.[pos[1]];
  if (cell === undefined) {
    return '#OOB';
  }

  const key = ref.toUpperCase();
  if (pendingReferences.has(key)) {
    return '#REF';
  }

  pendingReferences.add(key);
  const value = evaluateExpression(grid, letters, pendingReferences, cell);
  pendingReferences.delete(key);
  return value;
};

const refToIndex = (letters: string[], ref: string) => {
  const upper = ref.toUpperCase();
  if (letters.includes(upper.charAt(0))) {
    const tokens = upper.split('');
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

    const row = parseInt(tokens.join(''), 10);
    if (isNaN(row)) {
      return null;
    }

    const col = alpha.reduce((p, c, i) => {
      return p + letters.indexOf(c) + i * letters.length;
    }, 0);

    return [row - 1, col] as [number, number];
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

const evaluateExpression = (
  grid: string[][][],
  letters: string[],
  pendingReferences: Set<string>,
  expression: string[],
): string => {
  const operators = ['+', '-', '/', '*'];
  const evalStack: number[] = [];

  for (const token of expression) {
    if (operators.includes(token)) {
      const b = evalStack.pop();
      const a = evalStack.pop();
      if (a === undefined || b === undefined) {
        return '#ERR';
      }

      switch (token) {
        case '+':
          evalStack.push(a + b);
          break;
        case '-':
          evalStack.push(a - b);
          break;
        case '/':
          evalStack.push(a / b);
          break;
        case '*':
          evalStack.push(a * b);
          break;
      }
    } else {
      const result = resolveCellRef(grid, letters, pendingReferences, token);
      const value = parseFloat(result);

      if (isNaN(value)) {
        return result.startsWith('#') ? result : '#ERR';
      }

      evalStack.push(value);
    }
  }

  return evalStack.length === 1 ? String(evalStack[0]) : '#ERR';
};

const evaluateGrid = (letters: string[], grid: string[][][]) => {
 
  const evalCell = evaluateExpression.bind(null, grid, letters, new Set());

  const format = (cell: string[]) => {
    const value = evalCell(cell);
    const n = parseFloat(value);

    return isNaN(n) ? value : parseFloat(n.toFixed(5)).toString();
  };

  return grid.map((row) => row.map(format));
};

function parseAndEvaluateCsv(csvData: string) {
  return evaluateGrid(makeLetterArray(), parseInputToGrid(csvData));
}

if (import.meta.main) {
  const csvData = readFileSync('data/test-1-input.csv', 'utf-8');
  console.log('Input unevaluated grid:');
  console.log(parseInputToGrid(csvData));
  console.log('Output evaluated grid:');
  console.log(parseAndEvaluateCsv(csvData));
}

export {
  parseInputToGrid,
  refToIndex,
  resolveCellRef,
  evaluateExpression,
  evaluateGrid,
  parseAndEvaluateCsv,
};
