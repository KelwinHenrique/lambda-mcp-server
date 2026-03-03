import { buildResult, type JsonRpcId, type JsonRpcSuccess } from "../types/json-rpc";

const MCP_PROTOCOL_VERSION = "2024-11-05";

export function runInitialize(
  id: JsonRpcId,
  serverName: string,
  serverVersion: string
): JsonRpcSuccess {
  return buildResult(id, {
    protocolVersion: MCP_PROTOCOL_VERSION,
    capabilities: {
      tools: {
        listChanged: false,
      },
    },
    serverInfo: {
      name: serverName,
      version: serverVersion,
    },
  });
}
