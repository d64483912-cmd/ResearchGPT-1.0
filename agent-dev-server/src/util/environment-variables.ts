export const substituteEnvironmentVariable = (valueToProcess: string, values: Record<string, string>) => {
  const rawKey = valueToProcess.match(/{{.*}}/)?.[0];
    if (rawKey) {
      const key = rawKey.replace('{{', '').replace('}}', '');
      const keyValue = values[key];
      const newValue = valueToProcess.replace(rawKey, keyValue || '');
      return newValue;
  }
  return valueToProcess;
};

