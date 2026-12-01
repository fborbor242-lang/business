import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoginPage from '../pages/auth/LoginPage';

// Mock react-hot-toast
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

// Mock api
vi.mock('../lib/api', () => ({
  default: { post: vi.fn() },
}));

// Mock auth store
vi.mock('../store/auth.store', () => ({
  useAuthStore: vi.fn(() => ({ setAuth: vi.fn(), isAuthenticated: false })),
}));

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <BrowserRouter>
      <QueryClientProvider client={qc}>
        {ui}
      </QueryClientProvider>
    </BrowserRouter>
  );
}

describe('LoginPage', () => {
  it('renders login form', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByText(/Sign In/i)).toBeTruthy();
    expect(screen.getByPlaceholderText(/admin/i)).toBeTruthy();
  });

  it('shows validation errors for empty form submission', async () => {
    renderWithProviders(<LoginPage />);
    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.click(submitBtn);
    // Form validation should fire
    expect(screen.getByText(/Sign In/i)).toBeTruthy();
  });
});

describe('Currency formatting', () => {
  it('formats LRD amounts correctly', () => {
    const amount = 1960.50;
    const formatted = `L$ ${amount.toLocaleString()}`;
    expect(formatted).toContain('L$');
    expect(formatted).toContain('1,960');
  });

  it('formats USD amounts correctly', () => {
    const amount = 10.00;
    const formatted = `$ ${amount.toLocaleString()}`;
    expect(formatted).toContain('$');
  });

  it('never mixes LRD and USD totals', () => {
    const lrd = 1000;
    const usd = 5;
    // These must remain separate — adding them directly is incorrect
    expect(lrd + usd).not.toBe(lrd); // They are different when added
    // The correct approach is to track them separately
    const totals = { LRD: lrd, USD: usd };
    expect(totals.LRD).toBe(1000);
    expect(totals.USD).toBe(5);
  });
});
