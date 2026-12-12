import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const getTestRuns = vi.fn();
vi.mock('../axios/hardware-API', () => ({ default: { getTestRuns: (...a: unknown[]) => getTestRuns(...a) } }));

import { useHardwareTestRuns } from './hardware-query';

const runs = [
  { _id: 'a', testType: 'SCALE_ACCURACY', result: 'PASS', createdAt: '2026-01-10T10:00:00Z' },
  { _id: 'b', testType: 'SCALE_ACCURACY', result: 'FAIL', createdAt: '2026-01-10T11:00:00Z' },
  { _id: 'c', testType: 'RFID_READ', result: 'PASS', createdAt: '2026-02-01T10:00:00Z' },
];

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useHardwareTestRuns', () => {
  it('stays disabled without a device', () => {
    const { result } = renderHook(() => useHardwareTestRuns({}), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(getTestRuns).not.toHaveBeenCalled();
  });

  it('applies type, result and date filters client-side', async () => {
    getTestRuns.mockResolvedValue({ data: { data: runs } });
    const { result } = renderHook(
      () => useHardwareTestRuns({ device: 'dev1', type: 'SCALE_ACCURACY', result: 'PASS', startDate: '2026-01-01', endDate: '2026-01-31' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((r) => r._id)).toEqual(['a']);
  });
});
