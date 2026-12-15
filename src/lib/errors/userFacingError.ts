const TECHNICAL_ERROR_PATTERN = /(?:HTTP\s*\d{3}|sb-error-code|EDGE_FUNCTION_ERROR|GEMINI_HTTP_ERROR|FunctionsFetchError|FunctionsHttpError|FunctionsRelayError|PostgrestError|SQLSTATE|\b(?:TypeError|ReferenceError|SyntaxError)\b|\bat\s+.*\.(?:ts|tsx|js):\d+|failed to fetch|networkerror|\"?code\"?\s*:)/i;

type ErrorLike = { message?: unknown; status?: unknown; code?: unknown; context?: { status?: unknown; headers?: { get?: (name: string) => string | null } } };

export function getUserFacingErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const value = (error && typeof error === 'object' ? error : {}) as ErrorLike;
  const message = error instanceof Error ? error.message : typeof value.message === 'string' ? value.message : typeof error === 'string' ? error : '';
  const status = typeof value.status === 'number' ? value.status : typeof value.context?.status === 'number' ? value.context.status : undefined;
  const code = [value.code, value.context?.headers?.get?.('sb-error-code'), message].filter((item): item is string => typeof item === 'string').join(' ');
  if (/GEMINI_HTTP_ERROR|EDGE_FUNCTION_ERROR|HTTP\\s*5\\d\\d|high demand|overloaded|temporarily unavailable/i.test(code) || (status !== undefined && status >= 500)) return 'The service is temporarily busy. Please try again in a moment.';
  if (status === 429 || /rate.?limit|too many requests/i.test(code)) return 'Too many requests right now. Please wait a moment and try again.';
  if (status === 401 || /jwt expired|session expired|unauthorized/i.test(code)) return 'Your session may have expired. Please sign in again.';
  if (status === 403 || /permission denied|not authorized|forbidden/i.test(code)) return 'You do not have permission to complete this action.';
  if (/failed to fetch|networkerror|network request failed|load failed|offline/i.test(code)) return 'You appear to be offline. Check your internet connection and try again.';
  if (/timeout|timed out|aborterror/i.test(code)) return 'The request took too long. Please try again.';
  if (!message || TECHNICAL_ERROR_PATTERN.test(message) || /supabase|postgrest|postgres|database error|internal server/i.test(message)) return fallback;
  return message.length <= 180 ? message : fallback;
}
