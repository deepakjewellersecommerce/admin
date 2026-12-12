import { describe, it, expect, vi, beforeEach } from 'vitest';

const get = vi.fn().mockResolvedValue({ data: { data: [] } });

vi.mock('./instance', () => ({ default: { get: (...args: unknown[]) => get(...args) } }));

import { hardwareAPI } from './hardware-API';

describe('hardwareAPI.getTestRuns', () => {
  beforeEach(() => get.mockClear());

  it('throws without calling the API when no device is selected', async () => {
    await expect(hardwareAPI.getTestRuns({})).rejects.toThrow('Select a device');
    expect(get).not.toHaveBeenCalled();
  });

  it('calls the per-device route and does not send device as a query param', async () => {
    await hardwareAPI.getTestRuns({ device: 'dev1', result: 'PASS' });
    expect(get).toHaveBeenCalledWith(
      '/api/admin/hardware/devices/dev1/test-runs',
      { params: { result: 'PASS' } },
    );
  });
});
