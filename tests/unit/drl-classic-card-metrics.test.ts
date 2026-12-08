import { describe, expect, it } from "vitest";
import { classicCardCells } from "../../frontend/src/components/drl/classic-card-metrics";

describe("DRL Classic player card statistics", () => {
  it("uses the approved row-major order and distinguishes missing from zero", () => {
    const cells = classicCardCells(undefined, 22);
    expect(cells.map(c => c.code)).toEqual(["AUD","TPM","EPC","PR","AVG","MIN","PTS","GP","POD","TTI","TTO","BE"]);
    expect(cells.filter(c => c.value !== "—").map(c => [c.code,c.value])).toEqual([["GP","22"]]);
    expect(classicCardCells({teams_traded_in:0})[9].value).toBe("0");
  });
  it("formats signed price movements and independent team counts", () => {
    const cells = classicCardCells({current_price_aud:850000,round_one_price_aud:700000,expected_price_change_aud:-24000,positional_rank:3,average_fantasy_points:64.9,average_minutes:72,total_fantasy_points:1428,games_played:22,ownership_percent:8.4,teams_traded_in:1250,teams_traded_out:450,break_even:58});
    expect(cells.map(c => c.value)).toEqual(["$850K","+$150K","−$24K","#3","64.9","72","1,428","22","8.4%","1,250","450","58"]);
    expect([cells[1].tone,cells[2].tone,cells[9].tone,cells[10].tone]).toEqual(["positive","negative","positive","negative"]);
  });
  it("withholds invalid and incomplete values and permits zero or negative fantasy scores", () => {
    const cells=classicCardCells({current_price_aud:100000,ownership_percent:101,positional_rank:0,teams_traded_in:-1,total_fantasy_points:-4,break_even:0});
    expect([cells[1].value,cells[3].value,cells[8].value,cells[9].value]).toEqual(["—","—","—","—"]);
    expect([cells[6].value,cells[11].value]).toEqual(["-4","0"]);
  });
});
