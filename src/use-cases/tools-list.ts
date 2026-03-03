import { buildResult, type JsonRpcId, type JsonRpcSuccess } from "../types/json-rpc";

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  execute: (args: Record<string, unknown>) => Promise<string>;
}

export const toolRegistry: Record<string, ToolDefinition> = {
  weather_forecast: {
    name: "weather_forecast",
    description:
      "Get a short weather forecast from Open-Meteo public API by latitude and longitude.",
    inputSchema: {
      type: "object",
      properties: {
        latitude: {
          type: "number",
          description: "Latitude coordinate.",
          minimum: -90,
          maximum: 90,
        },
        longitude: {
          type: "number",
          description: "Longitude coordinate.",
          minimum: -180,
          maximum: 180,
        },
        days: {
          type: "number",
          description: "Forecast days (1 to 7).",
          minimum: 1,
          maximum: 7,
        },
      },
      required: ["latitude", "longitude"],
      additionalProperties: false,
    },
    execute: async (args) => {
      const latitude = numberArg(args.latitude, 0);
      const longitude = numberArg(args.longitude, 0);
      const days = Math.max(1, Math.min(7, Math.floor(numberArg(args.days, 3))));

      const url =
        "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${encodeURIComponent(String(latitude))}` +
        `&longitude=${encodeURIComponent(String(longitude))}` +
        "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
        "&timezone=auto" +
        `&forecast_days=${encodeURIComponent(String(days))}`;

      const data = await fetchJson(url);
      const record = asRecord(data);
      const daily = record ? asRecord(record.daily) : null;
      if (!daily) {
        throw new Error("Open-Meteo response does not include daily forecast data.");
      }

      const dates = arrayOfStrings(daily.time);
      const maxTemps = arrayOfNumbers(daily.temperature_2m_max);
      const minTemps = arrayOfNumbers(daily.temperature_2m_min);
      const precipProbs = arrayOfNumbers(daily.precipitation_probability_max);

      const lines = [
        `Weather Forecast (${latitude}, ${longitude})`,
        "- Source: Open-Meteo",
      ];

      const totalRows = Math.min(
        dates.length,
        maxTemps.length,
        minTemps.length,
        precipProbs.length
      );
      for (let i = 0; i < totalRows; i += 1) {
        lines.push(
          `- ${dates[i]}: min ${minTemps[i]}°C, max ${maxTemps[i]}°C, precipitation chance ${precipProbs[i]}%`
        );
      }

      if (totalRows === 0) {
        lines.push("- No forecast rows returned.");
      }

      return lines.join("\n");
    },
  },
};

export function runToolsList(id: JsonRpcId): JsonRpcSuccess {
  return buildResult(id, {
    tools: Object.values(toolRegistry).map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    })),
  });
}

function numberArg(value: unknown, defaultValue: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return defaultValue;
  return value;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function arrayOfStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function arrayOfNumbers(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => typeof item === "number");
}

async function fetchJson(
  url: string,
  init: Parameters<typeof fetch>[1] = {}
): Promise<Record<string, unknown> | unknown[]> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`HTTP ${response.status} calling ${url}: ${errorBody.slice(0, 300)}`);
  }

  const data: unknown = await response.json();
  if (!data || typeof data !== "object") {
    throw new Error(`Invalid JSON payload from ${url}`);
  }
  if (Array.isArray(data)) return data;
  return data as Record<string, unknown>;
}
