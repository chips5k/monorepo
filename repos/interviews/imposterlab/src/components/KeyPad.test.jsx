import { render, screen, fireEvent } from '@testing-library/react';
import KeyPad from './KeyPad';

describe('KeyPad', () => {
  test('each pad button dispatches its arrow keydown on window', () => {
    const seen = [];
    const listener = (e) => seen.push(e.key);
    window.addEventListener('keydown', listener);

    render(<KeyPad />);
    fireEvent.click(screen.getByLabelText('Arrow Up'));
    fireEvent.click(screen.getByLabelText('Arrow Left'));
    fireEvent.click(screen.getByLabelText('Arrow Right'));
    fireEvent.click(screen.getByLabelText('Arrow Down'));

    window.removeEventListener('keydown', listener);
    expect(seen).toEqual(['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown']);
  });
});
