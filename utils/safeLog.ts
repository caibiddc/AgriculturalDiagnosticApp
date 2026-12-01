type ErrorSummary = {category: 'cancelled' | 'network' | 'timeout' | 'http' | 'unknown'; status: number | null};

// Axios errors retain request headers/bodies, including Authorization and login data.
// Never serialize them, their messages, response payloads, or toJSON() output.
export function safeErrorSummary(error: unknown): ErrorSummary {
  try {
    const value = error as {code?: unknown; response?: {status?: unknown}} | null;
    const rawStatus = value?.response?.status;
    const status = typeof rawStatus === 'number' && Number.isInteger(rawStatus) && rawStatus >= 100 && rawStatus <= 599 ? rawStatus : null;
    if (value?.code === 'ERR_CANCELED') return {category: 'cancelled', status};
    if (value?.code === 'ERR_NETWORK') return {category: 'network', status};
    if (value?.code === 'ECONNABORTED' || value?.code === 'ETIMEDOUT') return {category: 'timeout', status};
    return {category: status === null ? 'unknown' : 'http', status};
  } catch {
    return {category: 'unknown', status: null};
  }
}

export function logSafeError(event: string, error: unknown) {
  console.warn(event, safeErrorSummary(error));
}
