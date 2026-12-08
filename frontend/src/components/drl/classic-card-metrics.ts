// The DRL Classic card contract. No example values are used in production.
export type ClassicCardMetrics = {
  current_price_aud?: number | null;
  round_one_price_aud?: number | null;
  expected_price_change_aud?: number | null;
  positional_rank?: number | null;
  average_fantasy_points?: number | null;
  average_minutes?: number | null;
  total_fantasy_points?: number | null;
  games_played?: number | null;
  ownership_percent?: number | null;
  teams_traded_in?: number | null;
  teams_traded_out?: number | null;
  break_even?: number | null;
};

type MetricCell = {
  code: string;
  label: string;
  value: string;
  tone: "neutral" | "positive" | "negative";
};

const integer = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("en-AU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const missing = "—";
function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
function count(value: unknown): value is number {
  return finite(value) && Number.isSafeInteger(value) && value >= 0;
}
function signedCash(value: number): string {
  const abs = Math.abs(value);
  const display = abs !== 0 && abs % 1000 === 0 ? integer.format(abs / 1000) + "K" : integer.format(abs);
  return (value < 0 ? "−" : value > 0 ? "+" : "") + "$" + display;
}
function tone(value: number): MetricCell["tone"] {
  return value > 0 ? "positive" : value < 0 ? "negative" : "neutral";
}
function cell(code: string, label: string, value = missing, colour: MetricCell["tone"] = "neutral"): MetricCell {
  return { code, label, value, tone: colour };
}

export function classicCardCells(metrics: ClassicCardMetrics | null | undefined, seasonAppearances?: number | null): MetricCell[] {
  const m = metrics ?? {};
  const current = m.current_price_aud;
  const opening = m.round_one_price_aud;
  const movement = count(current) && count(opening) ? current - opening : null;
  const expected = m.expected_price_change_aud;
  const rank = m.positional_rank;
  const average = m.average_fantasy_points;
  const minutes = m.average_minutes;
  const total = m.total_fantasy_points;
  const games = m.games_played ?? seasonAppearances;
  const ownership = m.ownership_percent;
  const ins = m.teams_traded_in;
  const outs = m.teams_traded_out;
  const breakEven = m.break_even;
  return [
    cell("AUD", "Australian dollar value", count(current) ? signedCash(current).replace(/^\+/, "") : missing),
    cell("TPM", "Total price movement since Round 1", movement === null ? missing : signedCash(movement), movement === null ? "neutral" : tone(movement)),
    cell("EPC", "Expected price change", finite(expected) && Number.isSafeInteger(expected) ? signedCash(expected) : missing, finite(expected) && Number.isSafeInteger(expected) ? tone(expected) : "neutral"),
    cell("PR", "Positional rank", count(rank) && rank > 0 ? "#" + integer.format(rank) : missing),
    cell("AVG", "Average fantasy points", finite(average) ? decimal.format(average) : missing),
    cell("MIN", "Average minutes played", finite(minutes) && minutes >= 0 ? integer.format(minutes) : missing),
    cell("PTS", "Total fantasy points", finite(total) ? integer.format(total) : missing),
    cell("GP", "Games played", count(games) ? integer.format(games) : missing),
    cell("POD", "Point of difference (ownership percentage)", finite(ownership) && ownership >= 0 && ownership <= 100 ? decimal.format(ownership) + "%" : missing),
    cell("TTI", "Teams traded in", count(ins) ? integer.format(ins) : missing, count(ins) && ins > 0 ? "positive" : "neutral"),
    cell("TTO", "Teams traded out", count(outs) ? integer.format(outs) : missing, count(outs) && outs > 0 ? "negative" : "neutral"),
    cell("BE", "Break-even", finite(breakEven) ? integer.format(breakEven) : missing)
  ];
}
