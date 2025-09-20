import { vi } from 'vitest';

// Setup globals that might be missing
Object.assign(globalThis, {
  fetch: vi.fn(),
  AbortController: class AbortController {
    signal = { aborted: false };
    abort = vi.fn(() => {
      this.signal.aborted = true;
    });
  },
});

// Mock timers
vi.stubGlobal('setTimeout', vi.fn((fn: Function, delay?: number) => {
  return 1;
}));

vi.stubGlobal('clearTimeout', vi.fn());