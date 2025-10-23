

export function parseJSONOutput(jsonStr: string) {
  if (!jsonStr.startsWith('```json')) {
    throw new Error('invalid json format');
  }

  const raw = jsonStr.split("```")[1].slice("json".length);
  const message = JSON.parse(raw);
  return message;
}