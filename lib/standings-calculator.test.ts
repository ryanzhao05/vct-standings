import { describe, expect, it } from 'vitest';
import { calculateStandings, isMatchDecided } from './standings-calculator';
import type { MatchWithTeams, Team } from './supabase';

function team(id: number, name: string, rounds: { won?: number; lost?: number } = {}): Team {
  return {
    id,
    name,
    region: 'americas',
    group_name: 'alpha',
    rounds_won: rounds.won ?? 0,
    rounds_lost: rounds.lost ?? 0,
    created_at: '',
  };
}

let nextMatchId = 1;
function match(team1: number, team2: number, score1: number, score2: number, completed = false): MatchWithTeams {
  return {
    id: nextMatchId++,
    team1_id: team1,
    team2_id: team2,
    team1_score: score1,
    team2_score: score2,
    is_completed: completed,
    region: 'americas',
    match_date: '',
    created_at: '',
    // The calculator only reads ids and scores; the joined team rows aren't needed.
    team1: undefined as unknown as Team,
    team2: undefined as unknown as Team,
  };
}

const names = (standings: { name: string }[]) => standings.map((s) => s.name);
const teams = (...list: string[]) => list.map((name, i) => team(i + 1, name));

describe('isMatchDecided', () => {
  it.each([
    [2, 0, true],
    [1, 2, true],
    [0, 0, false],
    [1, 0, false],
    [1, 1, false],
  ])('%i-%i -> %s', (score1, score2, expected) => {
    expect(isMatchDecided({ team1_score: score1, team2_score: score2 })).toBe(expected);
  });
});

describe('calculateStandings', () => {
  it('ranks by match record and marks the top 4 as qualified', () => {
    const [a, b, c, d, e] = teams('A', 'B', 'C', 'D', 'E');
    const standings = calculateStandings(
      [a, b, c, d, e],
      [match(1, 2, 2, 0), match(1, 3, 2, 0), match(2, 3, 2, 1), match(4, 5, 2, 0)]
    );

    expect(names(standings).slice(0, 2)).toEqual(['A', 'D']);
    expect(standings.map((s) => s.isQualified)).toEqual([true, true, true, true, false]);
    expect(standings[0]).toMatchObject({ wins: 2, losses: 0, mapWins: 4, mapLosses: 0, position: 1 });
  });

  it('assumes 13-7 rounds for each predicted map', () => {
    const [a, b] = teams('A', 'B');
    const [winner, loser] = calculateStandings([a, b], [match(1, 2, 2, 1)]);

    // A wins two maps 13-7 and loses one 7-13.
    expect(winner).toMatchObject({ name: 'A', roundWins: 33, roundLosses: 27 });
    expect(loser).toMatchObject({ name: 'B', roundWins: 27, roundLosses: 33 });
  });

  it('uses real round totals for completed matches instead of assuming 13-7', () => {
    const a = team(1, 'A', { won: 30, lost: 20 });
    const b = team(2, 'B', { won: 20, lost: 30 });
    const [winner] = calculateStandings([a, b], [match(1, 2, 2, 0, true)]);

    expect(winner).toMatchObject({ roundWins: 30, roundLosses: 20 });
  });

  it('ignores unplayed and partially entered scores', () => {
    const [a, b] = teams('A', 'B');
    for (const [s1, s2] of [[0, 0], [1, 0], [1, 1]]) {
      const standings = calculateStandings([a, b], [match(1, 2, s1, s2)]);
      for (const s of standings) {
        expect(s).toMatchObject({ wins: 0, losses: 0, mapWins: 0, mapLosses: 0 });
      }
    }
  });

  it('ranks a 3-0 team above a 2-0 team even if the 2-0 team has a better map differential', () => {
    const [a, b, c, d, e] = teams('A', 'B', 'C', 'D', 'E');
    const standings = calculateStandings(
      [a, b, c, d, e],
      [
        // A goes 3-0 with three 2-1 wins (+3 maps).
        match(1, 3, 2, 1), match(1, 4, 2, 1), match(1, 5, 2, 1),
        // B goes 2-0 with two 2-0 wins (+4 maps). A vs B is not played yet.
        match(2, 3, 2, 0), match(2, 4, 2, 0), match(1, 2, 0, 0),
      ]
    );

    expect(names(standings).slice(0, 2)).toEqual(['A', 'B']);
  });

  it('breaks a two-way tie on head-to-head before overall map differential', () => {
    const [a, b, c, d] = teams('A', 'B', 'C', 'D');
    const standings = calculateStandings(
      [a, b, c, d],
      [
        match(1, 2, 2, 1), // A beats B
        match(1, 3, 0, 2), // A loses badly
        match(2, 4, 2, 0), // B has the better overall map diff
      ]
    );

    // A and B are both 1-1; B is +1 on maps, A is -1, but A won the head-to-head.
    expect(names(standings).slice(0, 2)).toEqual(['C', 'A']);
    expect(names(standings).indexOf('A')).toBeLessThan(names(standings).indexOf('B'));
  });

  it('breaks a three-way tie on head-to-head record within the tied group', () => {
    const [a, b, c, d, e] = teams('A', 'B', 'C', 'D', 'E');
    const standings = calculateStandings(
      [a, b, c, d, e],
      [
        // Within the tied group A beat B and C, and B beat C.
        match(1, 2, 2, 1), match(1, 3, 2, 1), match(2, 3, 2, 1),
        // Results against D and E that bring A, B and C all to 2-2.
        // C gets the best overall map differential (+2 vs A's -2), which must not matter here.
        match(4, 1, 2, 0), match(5, 1, 2, 0), // A: 0-2
        match(2, 4, 2, 1), match(5, 2, 2, 1), // B: 1-1
        match(3, 4, 2, 0), match(3, 5, 2, 0), // C: 2-0
      ]
    );

    // E is 2-1 and D is 1-2, so the tied group sits in the middle.
    expect(names(standings)).toEqual(['E', 'A', 'B', 'C', 'D']);
  });

  it('falls back to overall map differential in a three-way tie when it is 0 for the leader', () => {
    // A, B and C are in a 2-1 cycle, so every head-to-head criterion is level.
    // Overall maps: A 0, B -1, C -1. B has the best round differential, which must not matter
    // because map differential is checked first.
    const a = team(1, 'A', { won: 100, lost: 100 });
    const b = team(2, 'B', { won: 150, lost: 100 });
    const c = team(3, 'C', { won: 100, lost: 120 });
    const d = team(4, 'D');
    const e = team(5, 'E');
    const standings = calculateStandings(
      [a, b, c, d, e],
      [
        match(1, 2, 2, 1, true), match(2, 3, 2, 1, true), match(3, 1, 2, 1, true),
        match(1, 5, 2, 1, true), match(1, 4, 1, 2, true),
        match(2, 5, 2, 1, true), match(2, 4, 0, 2, true),
        match(3, 5, 2, 1, true), match(3, 4, 0, 2, true),
      ]
    );

    const tied = names(standings).filter((n) => ['A', 'B', 'C'].includes(n));
    expect(tied).toEqual(['A', 'B', 'C']);
  });
});
