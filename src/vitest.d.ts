declare module "vitest" {
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void | Promise<void>): void;
  export interface Expectation<T> { toBe(expected: T): void; toEqual(expected: unknown): void; toBeTruthy(): void; toBeFalsy(): void; toContain(expected: unknown): void; }
  export function expect<T>(actual: T): Expectation<T>;
}
