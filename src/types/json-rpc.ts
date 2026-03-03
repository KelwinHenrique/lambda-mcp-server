export type JsonRpcId = string | number | null;

export interface JsonRpcRequest {
  jsonrpc: string;
  id?: JsonRpcId;
  method: string;
  params?: unknown;
}

export interface JsonRpcSuccess {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result: unknown;
}

export interface JsonRpcError {
  jsonrpc: "2.0";
  id: JsonRpcId;
  error: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export const JSON_RPC_VERSION = "2.0";

export function buildResult(id: JsonRpcId, result: unknown): JsonRpcSuccess {
  return {
    jsonrpc: JSON_RPC_VERSION,
    id,
    result,
  };
}

export function buildError(
  id: JsonRpcId,
  code: number,
  message: string,
  data?: unknown
): JsonRpcError {
  return {
    jsonrpc: JSON_RPC_VERSION,
    id,
    error: { code, message, data },
  };
}

export function isJsonRpcRequest(value: unknown): value is JsonRpcRequest {
  const record = asRecord(value);
  if (!record) return false;
  if (record.jsonrpc !== JSON_RPC_VERSION) return false;
  if (typeof record.method !== "string" || record.method.length === 0) return false;
  if ("id" in record) {
    const validId =
      typeof record.id === "string" ||
      typeof record.id === "number" ||
      record.id === null ||
      record.id === undefined;
    if (!validId) return false;
  }
  return true;
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}
