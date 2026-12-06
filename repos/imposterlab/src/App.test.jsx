import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from './App';

describe('App', () => {
  test('renders imposterlab header, navigation, and mocked content', async () => {
    render(<App />);

    expect(screen.getByText(/imposter/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'TV' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Movies' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simulcast' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kids' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Watchlist' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Astral Horizon').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Neon Shogun').length).toBeGreaterThan(0);
      expect(screen.getByText('The Seventh Observatory')).toBeInTheDocument();
      expect(screen.getAllByText('Clockwork Orchard').length).toBeGreaterThan(0);
    });
  });

  test('handles keyboard navigation without crashing', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('The Seventh Observatory')).toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
  });
});
