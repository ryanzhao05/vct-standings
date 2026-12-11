import TeamLogo from "./TeamLogo";

interface MatchTeam {
  name: string;
  logo_url?: string;
}

interface MatchPredictionProps {
  team1: MatchTeam;
  team2: MatchTeam;
  team1Score: number;
  team2Score: number;
  isCompleted?: boolean;
  onScoreChange: (team1Score: number, team2Score: number) => void;
}

// Every possible best-of-3 result, from team 1's side.
const OUTCOMES: readonly [number, number][] = [
  [2, 0],
  [2, 1],
  [1, 2],
  [0, 2],
];

function TeamSide({
  team,
  align,
  dimmed,
}: {
  team: MatchTeam;
  align: "left" | "right";
  dimmed: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 ${
        align === "right" ? "flex-row-reverse text-right" : ""
      }`}
    >
      <TeamLogo name={team.name} logoUrl={team.logo_url} size={22} />
      <span
        className={`truncate text-sm font-semibold transition-colors ${
          dimmed ? "text-steel" : "text-bone"
        }`}
      >
        {team.name.trim()}
      </span>
    </div>
  );
}

export default function MatchPrediction({
  team1,
  team2,
  team1Score,
  team2Score,
  isCompleted = false,
  onScoreChange,
}: MatchPredictionProps) {
  const isDecided =
    team1Score !== team2Score && Math.max(team1Score, team2Score) === 2;
  const team1Lost = isDecided && team2Score > team1Score;
  const team2Lost = isDecided && team1Score > team2Score;

  return (
    <li
      className={`grid grid-cols-2 items-center gap-x-3 gap-y-2.5 py-3 pl-3 pr-3 @lg:grid-cols-[1fr_auto_1fr] @lg:gap-y-0 @lg:py-2.5 @lg:pl-4 ${
        isDecided && !isCompleted
          ? "border-l-2 border-predict"
          : "border-l-2 border-transparent"
      }`}
    >
      <TeamSide team={team1} align="left" dimmed={team1Lost} />

      {isCompleted ? (
        <div
          className="font-compressed col-span-2 row-start-2 flex items-baseline justify-center gap-2 text-2xl leading-none @lg:col-span-1 @lg:row-start-auto @lg:w-[148px]"
          aria-label={`Final score ${team1Score} to ${team2Score}`}
        >
          <span className={team1Lost ? "text-steel" : "text-bone"}>
            {team1Score}
          </span>
          <span className="text-base text-steel">–</span>
          <span className={team2Lost ? "text-steel" : "text-bone"}>
            {team2Score}
          </span>
        </div>
      ) : (
        <div
          role="group"
          aria-label={`Predict ${team1.name.trim()} vs ${team2.name.trim()}`}
          className="col-span-2 row-start-2 flex gap-0.5 @lg:col-span-1 @lg:row-start-auto @lg:w-[148px]"
        >
          {OUTCOMES.map(([score1, score2]) => {
            const isSelected = score1 === team1Score && score2 === team2Score;
            const winner = score1 > score2 ? team1.name : team2.name;
            return (
              <button
                key={`${score1}-${score2}`}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${winner.trim()} wins ${Math.max(score1, score2)}–${Math.min(score1, score2)}`}
                title={isSelected ? "Click again to clear" : undefined}
                onClick={() =>
                  isSelected ? onScoreChange(0, 0) : onScoreChange(score1, score2)
                }
                className={`h-9 flex-1 cursor-pointer text-xs @lg:h-8 font-semibold tabular-nums transition-colors ${
                  isSelected
                    ? "bg-predict text-ink"
                    : "bg-raised text-steel hover:bg-rule hover:text-bone"
                }`}
              >
                {score1}–{score2}
              </button>
            );
          })}
        </div>
      )}

      <div className="col-start-2 row-start-1 min-w-0 @lg:col-start-auto @lg:row-start-auto">
        <TeamSide team={team2} align="right" dimmed={team2Lost} />
      </div>
    </li>
  );
}
