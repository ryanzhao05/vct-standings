import MatchPrediction from "./MatchPrediction";
import { MatchWithTeams } from "../../lib/supabase";

interface WeekSectionProps {
  title: string;
  matches: MatchWithTeams[];
  predictedMatchIds: Set<number>;
  onMatchScoreChange: (
    matchId: number,
    team1Score: number,
    team2Score: number
  ) => void;
}

export default function WeekSection({
  title,
  matches,
  predictedMatchIds,
  onMatchScoreChange,
}: WeekSectionProps) {
  const hasPredictions = matches.some((match) =>
    predictedMatchIds.has(match.id)
  );

  return (
    <section>
      <div className="flex h-9 items-center justify-between px-4">
        <h3 className="text-xs font-semibold text-steel">{title}</h3>
        {hasPredictions && (
          <button
            type="button"
            onClick={() =>
              matches.forEach((match) => onMatchScoreChange(match.id, 0, 0))
            }
            className="cursor-pointer text-xs font-semibold text-steel transition-colors hover:text-bone"
          >
            Clear week
          </button>
        )}
      </div>
      <ul className="divide-y divide-rule/60 bg-panel">
        {matches.map((match) => (
          <MatchPrediction
            key={match.id}
            team1={match.team1}
            team2={match.team2}
            team1Score={match.team1_score}
            team2Score={match.team2_score}
            isCompleted={match.is_completed}
            onScoreChange={(team1Score, team2Score) =>
              onMatchScoreChange(match.id, team1Score, team2Score)
            }
          />
        ))}
      </ul>
    </section>
  );
}
