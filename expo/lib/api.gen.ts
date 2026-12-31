// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface DeleteIdeaInput {
  id: string;
}
export interface DeleteIdeaOutput {
  id: string;
}
/** Removes one of the signed-in creator's ideas. */
export function deleteIdea(input: DeleteIdeaInput): Promise<DeleteIdeaOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteIdeaOutput>(`/api/public/ideas/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListIdeasOutput {
  ideas: {
    id: string;
    title: string;
    niche: string;
    platform: "tiktok" | "youtube" | "instagram" | "__unknown__";
    score: number;
    verdict: string;
    reasons: string[];
    hook: string;
    format: string;
    createdAt: string;
  }[];
}
/** The signed-in creator's ideas, highest view potential first. */
export function listIdeas(): Promise<ListIdeasOutput> {
  return api.get<ListIdeasOutput>(`/api/public/ideas`).then((data) => _knownEnums(data, {"props":{"ideas":{"items":{"props":{"platform":{"enum":["tiktok","youtube","instagram"]}}}}}}) as ListIdeasOutput);
}

export interface ScoreIdeaInput {
  title: string;
  niche: string;
  platform: "tiktok" | "youtube" | "instagram";
}
export interface ScoreIdeaOutput {
  id: string;
  title: string;
  niche: string;
  platform: "tiktok" | "youtube" | "instagram" | "__unknown__";
  score: number;
  verdict: string;
  reasons: string[];
  hook: string;
  format: string;
  createdAt: string;
}
/** Scores an idea's view potential with AI and saves it to the creator's ranking. */
export function scoreIdea(input: ScoreIdeaInput): Promise<ScoreIdeaOutput> {
  return api.post<ScoreIdeaOutput>(`/api/public/ideas`, input).then((data) => _knownEnums(data, {"props":{"platform":{"enum":["tiktok","youtube","instagram"]}}}) as ScoreIdeaOutput);
}
