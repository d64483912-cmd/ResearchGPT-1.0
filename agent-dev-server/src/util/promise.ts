export const wait = (delay = 500) =>
  new Promise((resolve) => {
    setTimeout(resolve, delay);
  });

export const retryOperation = async (
  operation: () => Promise<any>,
  maxAttempts: number = 10,
  retryDelay: number = 500
): Promise<any> => {
  let attempts = 0;
  while (attempts < maxAttempts) {
    try {
      // Attempt the passed asynchronous operation
      const result = await operation();
      return result;
    } catch (error) {
      attempts++;
      if (attempts >= maxAttempts) {
        // Throw the last error after max attempts
        throw error;
      }
      // Wait for retryDelay milliseconds before retrying
      await new Promise((resolve) => {
        setTimeout(resolve, retryDelay);
      });
    }
  }
};


export type Deferred =  {
  promise: Promise<any>;
  resolve: (value: any) => void;
  reject: (value: any) => void;
}

export const makeDeferred = () => {
  const deferred = {} as Deferred;
  deferred.promise = new Promise((resolve, reject) => {
    deferred.resolve = resolve;
    deferred.reject = reject;
  });
  return deferred;
};
