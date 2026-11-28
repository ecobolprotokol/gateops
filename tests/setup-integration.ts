import { vi } from "vitest";

global.crypto = {
  randomUUID: () => "test-uuid",
  getRandomValues: (arr: Uint8Array) => {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  },
  subtle: {
    digest: vi.fn(),
  },
} as unknown as Crypto;