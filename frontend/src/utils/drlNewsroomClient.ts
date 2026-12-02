import { supabase } from "./supabaseClient";

export type DrlMode = "classic" | "draft";
export interface DrlLeagueSummary {
  id: string;
  name: string;
  visibility: "public" | "private";
  memberRole: "commissioner" | "member";
  joinedAt: string;
}
export interface DrlNewsArticle {
  articleId: string;
  leagueId: string;
  roundNumber: number;
  category: string;
  title: string;
  summary: string;
  content: string;
  createdAt: string;
}

function requireClient() {
  if (!supabase) throw new Error("Supabase authentication is not configured.");
  return supabase;
}

async function requireSession() {
  const client = requireClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("Sign in to view your private DRL leagues.");
  return client;
}

export async function listDrlLeagues(mode: DrlMode): Promise<DrlLeagueSummary[]> {
  const client = await requireSession();
  const { data, error } = await client.functions.invoke("drl-league-newsroom", {
    body: { mode, action: "list_leagues" }
  });
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data?.leagues) ? data.leagues : [];
  return rows.map((row: Record<string, unknown>) => ({
    id: String(row.league_id),
    name: String(row.league_name),
    visibility: row.visibility === "public" ? "public" : "private",
    memberRole: row.member_role === "commissioner" ? "commissioner" : "member",
    joinedAt: String(row.joined_at)
  }));
}

export async function listDrlLeagueNews(
  mode: DrlMode,
  leagueId: string
): Promise<DrlNewsArticle[]> {
  if (!leagueId) throw new Error("Select a league before opening its newsroom.");
  const client = await requireSession();
  const { data, error } = await client.functions.invoke("drl-league-newsroom", {
    body: { mode, action: "list_news", leagueId }
  });
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data?.articles) ? data.articles : [];
  return rows.map((row: Record<string, unknown>) => ({
    articleId: String(row.article_id),
    leagueId: String(row.league_id),
    roundNumber: Number(row.round_number),
    category: String(row.category),
    title: String(row.title),
    summary: String(row.summary),
    content: String(row.content),
    createdAt: String(row.created_at)
  }));
}
