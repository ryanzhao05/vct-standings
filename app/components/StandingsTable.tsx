"use client";

import { Fragment, useLayoutEffect, useRef } from "react";
import TeamLogo from "./TeamLogo";
import type { TeamStanding } from "../../lib/standings-calculator";

const PLAYOFF_SPOTS = 4;

interface StandingsTableProps {
  title: string;
  standings: TeamStanding[];
  predictionCount: number;
}

function formatDiff(diff: number) {
  return diff > 0 ? `+${diff}` : `${diff}`;
}

/**
 * Slides rows from their previous position to their new one when the order changes,
 * so it's visible which teams moved after a prediction. Skipped for reduced motion.
 */
function useRowReorderAnimation(order: string) {
  const rows = useRef(new Map<number, HTMLTableRowElement>());
  const previousTops = useRef(new Map<number, number>());

  useLayoutEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    rows.current.forEach((row, teamId) => {
      const top = row.offsetTop;
      const previousTop = previousTops.current.get(teamId);
      if (!reduceMotion && previousTop !== undefined && previousTop !== top) {
        row.animate(
          [
            { transform: `translateY(${previousTop - top}px)` },
            { transform: "translateY(0)" },
          ],
          { duration: 380, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
        );
      }
      previousTops.current.set(teamId, top);
    });
  }, [order]);

  return (teamId: number) => (row: HTMLTableRowElement | null) => {
    if (row) rows.current.set(teamId, row);
    else rows.current.delete(teamId);
  };
}

export default function StandingsTable({
  title,
  standings,
  predictionCount,
}: StandingsTableProps) {
  const rowRef = useRowReorderAnimation(standings.map((t) => t.id).join(","));

  return (
    <section aria-label={`${title} standings`} className="bg-panel">
      <div className="flex items-end justify-between gap-4 px-4 pt-4 pb-3 sm:px-5">
        <h2 className="font-compressed text-[28px] leading-none">{title}</h2>
        {predictionCount > 0 && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-predict">
            <span aria-hidden className="h-1.5 w-1.5 bg-predict" />
            Includes {predictionCount} predicted{" "}
            {predictionCount === 1 ? "match" : "matches"}
          </p>
        )}
      </div>

      <table className="w-full border-collapse text-sm tabular-nums">
        <thead>
          <tr className="border-y border-rule text-left text-xs text-steel">
            <th scope="col" className="w-10 py-2 pl-4 font-medium sm:pl-5">
              <span className="sr-only">Position</span>
            </th>
            <th scope="col" className="py-2 font-medium">
              Team
            </th>
            <th scope="col" className="w-14 py-2 text-right font-medium">
              <abbr title="Match wins and losses" className="no-underline">
                W–L
              </abbr>
            </th>
            <th scope="col" className="w-14 py-2 text-right font-medium">
              <abbr title="Maps won and lost" className="no-underline">
                Maps
              </abbr>
            </th>
            <th
              scope="col"
              className="hidden w-20 py-2 text-right font-medium sm:table-cell"
            >
              <abbr title="Rounds won and lost" className="no-underline">
                Rounds
              </abbr>
            </th>
            <th scope="col" className="w-16 py-2 pr-4 text-right font-medium sm:pr-5">
              <abbr title="Round differential" className="no-underline">
                RD
              </abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {standings.map((team) => {
            const roundDiff = team.roundWins - team.roundLosses;
            return (
              <Fragment key={team.id}>
                {team.position === PLAYOFF_SPOTS + 1 && (
                  <tr aria-hidden>
                    <td colSpan={6} className="px-4 sm:px-5">
                      <div className="flex items-center gap-3 py-1.5">
                        <span className="h-px flex-1 bg-brand/60" />
                        <span className="text-[11px] font-semibold text-brand">
                          Top {PLAYOFF_SPOTS} advance to playoffs
                        </span>
                        <span className="h-px flex-1 bg-brand/60" />
                      </div>
                    </td>
                  </tr>
                )}
                <tr
                  ref={rowRef(team.id)}
                  className="relative border-b border-rule/60 bg-panel last:border-b-0"
                >
                  <td
                    className={`py-3 pl-4 sm:pl-5 ${
                      team.isQualified ? "text-brand" : "text-steel"
                    }`}
                  >
                    <span className="font-compressed text-lg leading-none">
                      {team.position}
                    </span>
                    <span className="sr-only">
                      {team.isQualified ? ", playoff spot" : ", eliminated"}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <TeamLogo name={team.name} logoUrl={team.logo_url} />
                      <span
                        className={`truncate font-semibold ${
                          team.isQualified ? "text-bone" : "text-bone/70"
                        }`}
                      >
                        {team.name.trim()}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 text-right font-semibold">
                    {team.wins}–{team.losses}
                  </td>
                  <td className="py-3 text-right text-bone/80">
                    {team.mapWins}–{team.mapLosses}
                  </td>
                  <td className="hidden py-3 text-right text-steel sm:table-cell">
                    {team.roundWins}–{team.roundLosses}
                  </td>
                  <td
                    className={`py-3 pr-4 text-right font-semibold sm:pr-5 ${
                      roundDiff > 0
                        ? "text-bone"
                        : roundDiff < 0
                          ? "text-steel"
                          : "text-bone/70"
                    }`}
                  >
                    {formatDiff(roundDiff)}
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
