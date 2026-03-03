import {
  asRecord,
  buildError,
  buildResult,
  type JsonRpcError,
  type JsonRpcId,
  type JsonRpcSuccess,
} from "../types/json-rpc";
import { toolRegistry } from "./tools-list";

interface ToolCallParams {
  name: string;
  arguments?: unknown;
}

export async function runToolsCall(
  id: JsonRpcId,
  params: unknown
): Promise<JsonRpcSuccess | JsonRpcError> {
  const call = asToolCallParams(params);
  if (!call) {
    return buildError(
      id,
      -32602,
      "Invalid params: expected { name: string, arguments?: object }."
    );
  }

  const tool = toolRegistry[call.name];
  if (!tool) {
    return buildError(id, -32602, `Unknown tool: ${call.name}`);
  }

  const args = asRecord(call.arguments) ?? {};
  try {
    const content = await tool.execute(args);
    return buildResult(id, {
      content: [
        {
          type: "text",
          text: content,
        },
      ],
    });
  } catch (error: unknown) {
    return buildError(
      id,
      -32000,
      "Tool execution failed.",
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

function asToolCallParams(value: unknown): ToolCallParams | null {
  const record = asRecord(value);
  if (!record) return null;
  if (typeof record.name !== "string" || record.name.length === 0) return null;
  return {
    name: record.name,
    arguments: record.arguments,
  };
}
