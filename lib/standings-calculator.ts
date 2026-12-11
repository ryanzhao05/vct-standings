import type { Team, MatchWithTeams } from './supabase';

// Group stage matches are best-of-3.
const MAPS_TO_WIN = 2;
// Predicted maps have no real round data, so each one is assumed to end 13-7.
const PREDICTED_MAP_WINNER_ROUNDS = 13;
const PREDICTED_MAP_LOSER_ROUNDS = 7;

// A match counts toward standings only once one team has reached MAPS_TO_WIN.
// Unplayed (0-0) and partially entered (e.g. 1-0) predictions are ignored.
export function isMatchDecided(match: Pick<MatchWithTeams, 'team1_score' | 'team2_score'>): boolean {
  const { team1_score, team2_score } = match;
  return team1_score !== team2_score && Math.max(team1_score, team2_score) === MAPS_TO_WIN;
}

export interface TeamStanding {
  id: number;
  name: string;
  abbreviation?: string;
  logo_url?: string;
  position: number;
  wins: number;
  losses: number;
  mapWins: number;
  mapLosses: number;
  roundWins: number;
  roundLosses: number;
  isQualified: boolean;
}

export function calculateStandings(teams: Team[], matches: MatchWithTeams[]): TeamStanding[] {
  // Initialize standings for all teams
  const standings: { [key: number]: TeamStanding } = {};
  
  teams.forEach(team => {
    standings[team.id] = {
      id: team.id,
      name: team.name,
      abbreviation: team.name.substring(0, 3).toUpperCase(), // Generate abbreviation from name
      logo_url: team.logo_url,
      position: 0,
      wins: 0,
      losses: 0,
      mapWins: 0,
      mapLosses: 0,
      roundWins: team.rounds_won || 0,
      roundLosses: team.rounds_lost || 0,
      isQualified: false,
    };
  });

  // Process each match
  matches.forEach(match => {
    const team1 = standings[match.team1_id];
    const team2 = standings[match.team2_id];

    if (!team1 || !team2 || !isMatchDecided(match)) return;

    const team1Score = match.team1_score;
    const team2Score = match.team2_score;

    if (team1Score > team2Score) {
      team1.wins++;
      team2.losses++;
    } else {
      team2.wins++;
      team1.losses++;
    }

    team1.mapWins += team1Score;
    team1.mapLosses += team2Score;
    team2.mapWins += team2Score;
    team2.mapLosses += team1Score;

    // Completed matches already have real round totals on the team row (rounds_won / rounds_lost),
    // so only predicted matches add assumed rounds.
    if (!match.is_completed) {
      const team1Rounds = team1Score * PREDICTED_MAP_WINNER_ROUNDS + team2Score * PREDICTED_MAP_LOSER_ROUNDS;
      const team2Rounds = team2Score * PREDICTED_MAP_WINNER_ROUNDS + team1Score * PREDICTED_MAP_LOSER_ROUNDS;
      team1.roundWins += team1Rounds;
      team1.roundLosses += team2Rounds;
      team2.roundWins += team2Rounds;
      team2.roundLosses += team1Rounds;
    }
  });

  // Convert to array and sort by standings criteria
  const standingsArray = Object.values(standings);
  
  // Helper function to get head-to-head matches between two teams
  const getHeadToHeadMatches = (team1Id: number, team2Id: number) => {
    return matches.filter(match =>
      isMatchDecided(match) && (
        (match.team1_id === team1Id && match.team2_id === team2Id) ||
        (match.team1_id === team2Id && match.team2_id === team1Id)
      )
    );
  };

  // Calculate head-to-head statistics
  const getHeadToHeadStats = (team1Id: number, team2Id: number) => {
    const h2hMatches = getHeadToHeadMatches(team1Id, team2Id);
    
    let team1Wins = 0;
    let team1MapWins = 0;
    let team1MapLosses = 0;
    let team1RoundWins = 0;
    let team1RoundLosses = 0;
    
    h2hMatches.forEach(match => {
      const isTeam1First = match.team1_id === team1Id;
      
      const team1Score = isTeam1First ? match.team1_score : match.team2_score;
      const team2Score = isTeam1First ? match.team2_score : match.team1_score;
      
      if (team1Score > team2Score) {
        team1Wins++;
      }
      
      team1MapWins += team1Score;
      team1MapLosses += team2Score;
      
      // Calculate rounds for this match
      const totalMaps = team1Score + team2Score;
      for (let map = 0; map < totalMaps; map++) {
        if (map < team1Score) {
          team1RoundWins += 13;
          team1RoundLosses += 9;
        } else {
          team1RoundWins += 9;
          team1RoundLosses += 13;
        }
      }
    });
    
    return {
      team1Wins,
      team1MapDiff: team1MapWins - team1MapLosses,
      team1RoundDiff: team1RoundWins - team1RoundLosses
    };
  };

  // Compare wins and losses directly: win rate alone makes 3-0 and 2-0 look identical.
  const haveSameRecord = (a: TeamStanding, b: TeamStanding) =>
    a.wins === b.wins && a.losses === b.losses;

    // Helper function to apply tiebreakers between two teams
  const applyTiebreakers = (a: TeamStanding, b: TeamStanding): number => {
    const h2hStats = getHeadToHeadStats(a.id, b.id);
    
    // Only use head-to-head if teams have actually played each other
    if (h2hStats.team1Wins > 0 || h2hStats.team1MapDiff !== 0 || h2hStats.team1RoundDiff !== 0) {
      if (h2hStats.team1Wins > 0) {
        return -1; // Team A wins
      } else if (h2hStats.team1Wins === 0 && h2hStats.team1MapDiff !== 0) {
        return 1; // Team A loses
      }
      
      // Head-to-head Map Differential
      if (h2hStats.team1MapDiff !== 0) {
        return h2hStats.team1MapDiff;
      }
      
      // Head-to-head Round Differential
      if (h2hStats.team1RoundDiff !== 0) {
        return h2hStats.team1RoundDiff;
      }
    }
    
    // If no head-to-head data use overall differentials
    // Map Differential
    const aMapDiff = a.mapWins - a.mapLosses;
    const bMapDiff = b.mapWins - b.mapLosses;
    if (aMapDiff !== bMapDiff) {
      return bMapDiff - aMapDiff;
    }
    
    // Round Differential
    const aRoundDiff = a.roundWins - a.roundLosses;
    const bRoundDiff = b.roundWins - b.roundLosses;
    return bRoundDiff - aRoundDiff;
  };

  // Get head-to-head match score between two teams
  const getH2HMatchScore = (a: TeamStanding, b: TeamStanding): number => {
    const h2hStats = getHeadToHeadStats(a.id, b.id);
    if (h2hStats.team1Wins > 0) return 1; // A wins
    if (h2hStats.team1Wins === 0 && h2hStats.team1MapDiff !== 0) return -1; 
    return 0; // Tie
  };

  // Get head-to-head map differential between two teams
  const getH2HMapDiff = (a: TeamStanding, b: TeamStanding): number => {
    const h2hStats = getHeadToHeadStats(a.id, b.id);
    return h2hStats.team1MapDiff;
  };

  // Get head-to-head round differential between two teams
  const getH2HRoundDiff = (a: TeamStanding, b: TeamStanding): number => {
    const h2hStats = getHeadToHeadStats(a.id, b.id);
    return h2hStats.team1RoundDiff;
  };

  // Helper function to apply subgroup tiebreaker
  const applySubgroupTiebreaker = (teams: TeamStanding[], criterion: 'match' | 'map' | 'round' | 'overallMap' | 'overallRound'): TeamStanding[] => {
    if (teams.length <= 1) return teams;
    if (teams.length === 2) {
      const result = applyTiebreakers(teams[0], teams[1]);
      return result <= 0 ? teams : [teams[1], teams[0]];
    }

    // For 3+ teams, find the clearly highest ranked team
    const getCriterionValue = (team: TeamStanding): number => {
      switch (criterion) {
        case 'match':
          // Calculate overall head-to-head record against all other teams
          let wins = 0, losses = 0, totalMatches = 0;
          for (const otherTeam of teams) {
            if (otherTeam.id === team.id) continue;
            const h2hMatches = getHeadToHeadMatches(team.id, otherTeam.id);
            if (h2hMatches.length > 0) {
              totalMatches++;
              const h2hScore = getH2HMatchScore(team, otherTeam);
              if (h2hScore > 0) wins++;
              else if (h2hScore < 0) losses++;
            }
          }

          return totalMatches > 0 ? wins - losses : 0;
        case 'map':
          // Calculate overall head-to-head map differential
          let mapDiff = 0, hasMapMatches = false;
          for (const otherTeam of teams) {
            if (otherTeam.id === team.id) continue;
            const h2hMatches = getHeadToHeadMatches(team.id, otherTeam.id);
            if (h2hMatches.length > 0) {
              hasMapMatches = true;
              mapDiff += getH2HMapDiff(team, otherTeam);
            }
          }
          return hasMapMatches ? mapDiff : 0;
        case 'round':
          // Calculate overall head-to-head round differential
          let roundDiff = 0, hasRoundMatches = false;
          for (const otherTeam of teams) {
            if (otherTeam.id === team.id) continue;
            const h2hMatches = getHeadToHeadMatches(team.id, otherTeam.id);
            if (h2hMatches.length > 0) {
              hasRoundMatches = true;
              roundDiff += getH2HRoundDiff(team, otherTeam);
            }
          }
          return hasRoundMatches ? roundDiff : 0;
        case 'overallMap':
          return team.mapWins - team.mapLosses;
        case 'overallRound':
          return team.roundWins - team.roundLosses;
        default:
          return 0;
      }
    };

    // Calculate criterion values for all teams
    const teamValues = teams.map(team => ({
      team,
      value: getCriterionValue(team)
    }));

    // Find the maximum value
    const maxValue = Math.max(...teamValues.map(tv => tv.value));
    
    // Find all teams with the maximum value (the top subgroup)
    const topTeams = teamValues.filter(tv => tv.value === maxValue).map(tv => tv.team);
    const remainingTeams = teamValues.filter(tv => tv.value < maxValue).map(tv => tv.team);

    // If every team has the same value this criterion can't split them, so move to the next one.
    // (Don't treat maxValue === 0 as "can't split": overall map/round differentials can legitimately
    // be 0 for the leader and negative for everyone else.)
    if (remainingTeams.length === 0) {
      const nextCriterion = criterion === 'match' ? 'map' : 
                           criterion === 'map' ? 'round' : 
                           criterion === 'round' ? 'overallMap' : 
                           criterion === 'overallMap' ? 'overallRound' : null;
      
      if (nextCriterion) {
        return applySubgroupTiebreaker(teams, nextCriterion);
      }
      return teams; 
    }

    // Sort the top subgroup and remaining subgroup separately
    const sortedTopTeams = topTeams.length === 1 ? topTeams : 
                          applySubgroupTiebreaker(topTeams, 'match');
    const sortedRemainingTeams = remainingTeams.length === 1 ? remainingTeams : 
                                applySubgroupTiebreaker(remainingTeams, 'match');

    return [...sortedTopTeams, ...sortedRemainingTeams];
  };

  standingsArray.sort((a, b) => {
    // Primary: Win-Loss record
    const aWinRate = a.wins / (a.wins + a.losses) || 0;
    const bWinRate = b.wins / (b.wins + b.losses) || 0;
    
    if (aWinRate !== bWinRate) {
      return bWinRate - aWinRate;
    }
    
    if (a.losses !== b.losses) {
      return a.losses - b.losses;
    }

    // Same win rate and losses but different wins only happens for unbeaten teams (3-0 vs 2-0).
    if (a.wins !== b.wins) {
      return b.wins - a.wins;
    }

    // Identical records: apply tiebreakers
    return applyTiebreakers(a, b);
  });

  // Apply subgroup tiebreaker for teams with same record
  let i = 0;
  while (i < standingsArray.length) {
    let j = i + 1;
    while (j < standingsArray.length && haveSameRecord(standingsArray[i], standingsArray[j])) {
      j++;
    }
    
    if (j - i > 2) {
      // 3+ teams tied, apply subgroup tiebreaker
      const tiedTeams = standingsArray.slice(i, j);
      // Start with head-to-head match score
      const sortedTiedTeams = applySubgroupTiebreaker(tiedTeams, 'match');
      
      // Replace the tied teams with sorted result
      for (let k = 0; k < sortedTiedTeams.length; k++) {
        standingsArray[i + k] = sortedTiedTeams[k];
      }
    }
    
    i = j;
  }

  // Assign positions and qualification status
  standingsArray.forEach((team, index) => {
    team.position = index + 1;
    team.isQualified = index < 4; // Top 4 qualify
  });

  return standingsArray;
} 