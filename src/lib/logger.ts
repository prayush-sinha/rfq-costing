export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  requestId?: string;
  route?: string;
  durationMs?: number;
  [key: string]: unknown;
}

const SENSITIVE_KEY_PATTERN =
  /password|secret|token|authorization|apikey|api_key|cookie|emailtext|email_text/i;

const REDACTED = "[REDACTED]";

function redactValue(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
    };
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return "[CIRCULAR]";
    seen.add(value);
    return value.map((item) => redactValue(item, seen));
  }
  if (typeof value === "object") {
    if (seen.has(value as object)) return "[CIRCULAR]";
    seen.add(value as object);
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = REDACTED;
      } else {
        out[k] = redactValue(v, seen);
      }
    }
    return out;
  }
  return value;
}

export function redactMeta<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return redactValue(obj, new WeakSet<object>()) as Record<string, unknown>;
}

const SAFE_REQUEST_ID = /^[a-zA-Z0-9._:-]{1,128}$/;

export function createRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function sanitizeRequestId(raw?: string | null): string {
  return raw && SAFE_REQUEST_ID.test(raw) ? raw : createRequestId();
}

function emit(level: LogLevel, msg: string, meta?: LogContext): void {
  const safeMeta = meta ? redactMeta(meta) : {};
  const payload = {
    ts: new Date().toISOString(),
    level,
    service: "rfq-costing",
    msg,
    ...safeMeta,
  };
  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (msg: string, meta?: LogContext) => emit("info", msg, meta),
  warn: (msg: string, meta?: LogContext) => emit("warn", msg, meta),
  error: (msg: string, meta?: LogContext) => emit("error", msg, meta),
};
