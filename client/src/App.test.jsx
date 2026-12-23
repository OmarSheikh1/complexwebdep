import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import axios from 'axios';
import App from './App';

vi.mock('axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  vi.resetAllMocks();
  axios.get.mockImplementation(async (url) => ({
    data: url.endsWith('/all') ? [{ number: 5 }] : { 5: '8' },
  }));
  axios.post.mockResolvedValue({ data: { working: true } });
});

test('loads and displays Fibonacci data', async () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /learn react/i })).toBeInTheDocument();
  expect(await screen.findByText('For index 5 I calculated 8')).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledWith('/api/values/current', expect.any(Object));
  expect(axios.get).toHaveBeenCalledWith('/api/values/all', expect.any(Object));
});

test('navigates to the other page and back', async () => {
  render(<App />);
  await screen.findByText('For index 5 I calculated 8');
  fireEvent.click(screen.getByRole('link', { name: 'Other Page' }));
  expect(screen.getByRole('link', { name: 'Go back home' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Go back home' }));
  expect(await screen.findByText('For index 5 I calculated 8')).toBeInTheDocument();
});

test('submits an index and refreshes values', async () => {
  render(<App />);
  await screen.findByText('For index 5 I calculated 8');
  fireEvent.change(screen.getByLabelText('Enter your index:'), { target: { value: '6' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

  await waitFor(() => {
    expect(axios.post).toHaveBeenCalledWith('/api/values', { index: 6 });
    expect(screen.getByLabelText('Enter your index:')).toHaveValue(null);
    expect(axios.get).toHaveBeenCalledTimes(4);
  });
});

test('shows an API error if data cannot be loaded', async () => {
  axios.get.mockRejectedValue(new Error('Network error'));
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load values');
});
