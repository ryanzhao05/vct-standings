import WeekSection from "./WeekSection";
import { MatchWithTeams } from "../../lib/supabase";
import { groupMatchesByWeek } from "../../lib/match-utils";

interface GroupMatchesProps {
  title: string;
  matches: MatchWithTeams[];
  predictedMatchIds: Set<number>;
  onMatchScoreChange: (
    matchId: number,
    team1Score: number,
    team2Score: number
  ) => void;
}

export default function GroupMatches({
  title,
  matches,
  predictedMatchIds,
  onMatchScoreChange,
}: GroupMatchesProps) {
  return (
    <section aria-label={title} className="space-y-1">
      {groupMatchesByWeek(matches).map((week) => (
        <WeekSection
          key={week.week}
          title={week.title}
          matches={week.matches}
          predictedMatchIds={predictedMatchIds}
          onMatchScoreChange={onMatchScoreChange}
        />
      ))}
    </section>
  );
}
