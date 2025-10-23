/**
 * Executes a promise with a specified timeout.
 * @param promise The promise to execute.
 * @param ms The timeout duration in milliseconds.
 * @param onTimeout A function that returns the Error to be thrown on timeout.
 * @returns The result of the promise if it resolves within the timeout.
 * @throws The error returned by onTimeout if the promise times out.
 * @throws Any error rejected by the original promise.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  onTimeout: () => Error
): Promise<T> {
  let timeoutId: NodeJS.Timeout | undefined = undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(onTimeout());
    }, ms);
  });

  try {
    // Race the actual promise against the timeout
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    // Clear the timeout regardless of the outcome
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
} 