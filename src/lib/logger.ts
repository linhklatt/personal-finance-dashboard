type LogFields = Record<string, unknown>;

// Fields that should never reach logs, even if accidentally passed in.
const SENSITIVE_KEYS = new Set([
  "access_token",
  "accessToken",
  "public_token",
  "publicToken",
  "PLAID_SECRET",
]);

function redact(fields?: LogFields): LogFields | undefined {
  if (!fields) return fields;
  const clean: LogFields = {};
  for (const [key, value] of Object.entries(fields)) {
    clean[key] = SENSITIVE_KEYS.has(key) ? "[redacted]" : value;
  }
  return clean;
}

export const logger = {
  info(message: string, fields?: LogFields) {
    console.log(JSON.stringify({ level: "info", message, ...redact(fields) }));
  },
  error(message: string, fields?: LogFields) {
    console.error(JSON.stringify({ level: "error", message, ...redact(fields) }));
  },
  warn(message: string, fields?: LogFields) {
    console.warn(JSON.stringify({ level: "warn", message, ...redact(fields) }));
  },
};

// Pulls the fields worth logging out of a Plaid SDK error without leaking
// the request body (which can carry the access token).
export function plaidErrorFields(err: unknown): LogFields {
  const data = (err as { response?: { data?: LogFields } })?.response?.data;
  if (!data) return { message: err instanceof Error ? err.message : String(err) };
  return {
    error_type: data.error_type,
    error_code: data.error_code,
    error_message: data.error_message,
    request_id: data.request_id,
  };
}
