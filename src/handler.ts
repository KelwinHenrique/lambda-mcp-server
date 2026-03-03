import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from "aws-lambda";
import { runInitialize } from "./use-cases/initialize";
import { runToolsCall } from "./use-cases/tools-call";
import { runToolsList } from "./use-cases/tools-list";
import {
  buildError,
  isJsonRpcRequest,
  type JsonRpcError,
  type JsonRpcRequest,
  type JsonRpcSuccess,
} from "./types/json-rpc";

const SERVER_NAME = process.env.MCP_SERVER_NAME ?? "lambda-mcp-server";
const SERVER_VERSION = process.env.MCP_SERVER_VERSION ?? "1.0.0";

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyStructuredResultV2> => {
  let parsedRequest: unknown;

  try {
    parsedRequest = JSON.parse(readBody(event));
  } catch {
    return jsonResponse(
      buildError(null, -32700, "Parse error: request body is not valid JSON."),
      400
    );
  }

  if (!isJsonRpcRequest(parsedRequest)) {
    return jsonResponse(buildError(null, -32600, "Invalid Request"), 400);
  }

  const request = parsedRequest;

  if (request.id === undefined) {
    await dispatch(request).catch(() => undefined);
    return { statusCode: 202, body: "" };
  }

  const rpcResponse = await dispatch(request);
  return jsonResponse(rpcResponse, 200);
};

async function dispatch(request: JsonRpcRequest): Promise<JsonRpcSuccess | JsonRpcError> {
  switch (request.method) {
    case "initialize":
      return runInitialize(request.id ?? null, SERVER_NAME, SERVER_VERSION);

    case "tools/list":
      return runToolsList(request.id ?? null);

    case "tools/call":
      return runToolsCall(request.id ?? null, request.params);

    default:
      return buildError(request.id ?? null, -32601, `Method not found: ${request.method}`);
  }
}

function readBody(event: APIGatewayProxyEventV2): string {
  if (!event.body) {
    throw new Error("Request body is required.");
  }

  if (event.isBase64Encoded) {
    return Buffer.from(event.body, "base64").toString("utf8");
  }

  return event.body;
}

function jsonResponse(
  payload: JsonRpcSuccess | JsonRpcError,
  statusCode: number
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  };
}
