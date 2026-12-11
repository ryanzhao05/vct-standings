"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import Header from "./components/Header";
import { REGIONS, type Region } from "./components/RegionTabs";
import StandingsTable from "./components/StandingsTable";
import GroupMatches from "./components/GroupMatches";
import Notification from "./components/Notification";
import ContactModal from "./components/ContactModal";
import EndOfSeasonModal from "./components/EndOfSeasonModal";
import { calculateStandings } from "../lib/standings-calculator";
import {
  getTeamsByRegion,
  getMatchesByRegion,
  trackShareEvent,
} from "../lib/supabase-data";
import { dataCache } from "../lib/data-cache";
import {
  getPredictionsForRegion,
  savePrediction,
  deletePrediction,
  deleteAllPredictions,
} from "../lib/local-storage";
import {
  generateShareUrl,
  copyToClipboard,
  extractShareDataFromUrl,
} from "../lib/share-utils";
import { Team, MatchWithTeams } from "../lib/supabase";

export default function Home() {
  const [selectedRegion, setSelectedRegion] = useState<Region>("americas");
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<MatchWithTeams[]>([]);
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<{
    [key: number]: { team1Score: number; team2Score: number };
  }>({});
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "error";
    isVisible: boolean;
  }>({ message: "", type: "success", isVisible: false });
  const [showContactModal, setShowContactModal] = useState(false);
  const [showEndOfSeasonModal, setShowEndOfSeasonModal] = useState(false);
  const [isResimulating, setIsResimulating] = useState(false);

  useEffect(() => {
    setShowEndOfSeasonModal(true);
  }, []);

  const handleViewCompleted = () => {
    setShowEndOfSeasonModal(false);
    setIsResimulating(false);
  };

  const handleResimulate = () => {
    setShowEndOfSeasonModal(false);
    setIsResimulating(true);

    // Clear all predictions for all regions to start fresh
    REGIONS.forEach((region) => {
      deleteAllPredictions(region.id);
    });
    setPredictions({});
  };

  // Switching modes from the page keeps existing predictions; only the
  // end-of-season dialog's "Simulate from week 1" starts from a clean slate.
  const handleEnterSimulation = () => setIsResimulating(true);

  // Preload data for other regions in the background
  useEffect(() => {
    const preloadOtherRegions = async () => {
      const otherRegions = REGIONS.filter((r) => r.id !== selectedRegion);

      for (const region of otherRegions) {
        // Only preload if not already cached
        if (!dataCache.hasCachedData(region.id)) {
          try {
            const [teamsData, matchesData] = await Promise.all([
              getTeamsByRegion(region.id),
              getMatchesByRegion(region.id),
            ]);

            dataCache.setTeams(region.id, teamsData);
            dataCache.setMatches(region.id, matchesData);
          } catch (error) {
            console.error(`Error preloading data for ${region.id}:`, error);
          }
        }
      }
    };

    // Preload after a short delay to not interfere with current region loading
    const timer = setTimeout(preloadOtherRegions, 1000);
    return () => clearTimeout(timer);
  }, [selectedRegion]);

  useEffect(() => {
    const shareData = extractShareDataFromUrl();
    if (shareData) {
      setSelectedRegion(shareData.region as Region);

      // Convert predictions to the format expected by the app
      const predictionsMap: {
        [key: number]: { team1Score: number; team2Score: number };
      } = {};
      shareData.predictions.forEach((pred) => {
        predictionsMap[pred.matchId] = {
          team1Score: pred.team1Score,
          team2Score: pred.team2Score,
        };
      });
      setPredictions(predictionsMap);

      shareData.predictions.forEach((pred) => {
        savePrediction(
          pred.matchId,
          pred.team1Score,
          pred.team2Score,
          pred.region,
        );
      });

      // Clear the URL parameter
      const url = new URL(window.location.href);
      url.searchParams.delete("share");
      window.history.replaceState({}, "", url.toString());

      setNotification({
        message: `Imported ${shareData.predictions.length} predictions`,
        type: "success",
        isVisible: true,
      });
    }
  }, []);

  // Fetch data when region changes
  useEffect(() => {
    async function fetchData() {
      // Check if we have cached data
      const cachedTeams = dataCache.getTeams(selectedRegion);
      const cachedMatches = dataCache.getMatches(selectedRegion);

      if (cachedTeams && cachedMatches) {
        // Use cached data
        setTeams(cachedTeams);
        setMatches(cachedMatches);
      } else {
        // Fetch fresh data
        setLoading(true);
        try {
          const [teamsData, matchesData] = await Promise.all([
            getTeamsByRegion(selectedRegion),
            getMatchesByRegion(selectedRegion),
          ]);

          // Cache the data
          dataCache.setTeams(selectedRegion, teamsData);
          dataCache.setMatches(selectedRegion, matchesData);

          setTeams(teamsData);
          setMatches(matchesData);
        } catch (error) {
          console.error("Error fetching data:", error);
        } finally {
          setLoading(false);
        }
      }

      // Load user's predictions for this region
      const userPredictions = getPredictionsForRegion(selectedRegion);
      const predictionsMap: {
        [key: number]: { team1Score: number; team2Score: number };
      } = {};
      userPredictions.forEach((pred) => {
        predictionsMap[pred.matchId] = {
          team1Score: pred.team1Score,
          team2Score: pred.team2Score,
        };
      });
      setPredictions(predictionsMap);
    }

    fetchData();
  }, [selectedRegion]);

  // Group teams by their group
  const groupAlphaTeams = teams.filter((team) => team.group_name === "alpha");
  const groupOmegaTeams = teams.filter((team) => team.group_name === "omega");

  // Filter matches based on resimulation mode
  const getFilteredMatches = (allMatches: MatchWithTeams[]) => {
    if (isResimulating) {
      return allMatches.map((match) => ({
        ...match,
        team1_score: 0,
        team2_score: 0,
        is_completed: false,
      }));
    }

    return allMatches;
  };

  // A prediction only applies to a match that's still open in the current mode.
  // In final-standings mode, completed matches always show the official result,
  // even if a prediction for them was saved while simulating.
  const isPredicted = (match: MatchWithTeams) =>
    !match.is_completed && predictions[match.id] !== undefined;

  const applyPredictions = (groupMatches: MatchWithTeams[]) =>
    getFilteredMatches(groupMatches).map((match) =>
      isPredicted(match)
        ? {
            ...match,
            team1_score: predictions[match.id].team1Score,
            team2_score: predictions[match.id].team2Score,
          }
        : match,
    );

  const isInGroup = (groupTeams: Team[]) => (match: MatchWithTeams) =>
    groupTeams.some(
      (team) => team.id === match.team1_id || team.id === match.team2_id,
    );

  const groupAlphaMatches = applyPredictions(
    matches.filter(isInGroup(groupAlphaTeams)),
  );
  const groupOmegaMatches = applyPredictions(
    matches.filter(isInGroup(groupOmegaTeams)),
  );

  const groupAlphaPredictionCount =
    groupAlphaMatches.filter(isPredicted).length;
  const groupOmegaPredictionCount =
    groupOmegaMatches.filter(isPredicted).length;

  // In resimulation mode, reset team round counts to 0
  const getResimulatedTeams = (teams: Team[]) => {
    if (!isResimulating) return teams;

    return teams.map((team) => ({
      ...team,
      rounds_won: 0,
      rounds_lost: 0,
    }));
  };

  // Calculate standings based on current match predictions
  const groupAlphaStandings = calculateStandings(
    getResimulatedTeams(groupAlphaTeams),
    groupAlphaMatches,
  );
  const groupOmegaStandings = calculateStandings(
    getResimulatedTeams(groupOmegaTeams),
    groupOmegaMatches,
  );

  const handleResetAll = () => {
    // Delete all predictions for current region
    deleteAllPredictions(selectedRegion);
    setPredictions({});
  };

  const handleShareLink = async () => {
    try {
      // Get current predictions for the selected region
      const currentPredictions = getPredictionsForRegion(selectedRegion);

      const activePredictions = currentPredictions.filter(
        (pred) => pred.team1Score > 0 || pred.team2Score > 0,
      );

      if (activePredictions.length === 0) {
        setNotification({
          message: "No predictions to share. Make some predictions first!",
          type: "error",
          isVisible: true,
        });
        return;
      }

      // Generate share URL
      const shareUrl = generateShareUrl(activePredictions, selectedRegion);

      if (!shareUrl) {
        setNotification({
          message: "Failed to generate share link",
          type: "error",
          isVisible: true,
        });
        return;
      }

      const success = await copyToClipboard(shareUrl);

      if (success) {
        await trackShareEvent(
          selectedRegion,
          activePredictions.length,
          shareUrl,
        );

        setNotification({
          message: "Share link copied to clipboard!",
          type: "success",
          isVisible: true,
        });
      } else {
        setNotification({
          message: `Share link ready! Click to copy: ${shareUrl}`,
          type: "success",
          isVisible: true,
        });
      }
    } catch (error) {
      console.error("Error sharing predictions:", error);
      setNotification({
        message: "Failed to share predictions",
        type: "error",
        isVisible: true,
      });
    }
  };

  const handleRegionChange = (region: Region) => {
    setSelectedRegion(region);
  };

  const handleMatchScoreChange = (
    matchId: number,
    team1Score: number,
    team2Score: number,
  ) => {
    // If both scores are 0, remove the prediction
    if (team1Score === 0 && team2Score === 0) {
      deletePrediction(matchId, selectedRegion);

      setPredictions((prev) => {
        const newPredictions = { ...prev };
        delete newPredictions[matchId];
        return newPredictions;
      });
    } else {
      // Save prediction to local storage
      savePrediction(matchId, team1Score, team2Score, selectedRegion);

      // Update local state
      setPredictions((prev) => ({
        ...prev,
        [matchId]: { team1Score, team2Score },
      }));
    }
  };

  const region = REGIONS.find((r) => r.id === selectedRegion) ?? REGIONS[0];
  const regionName = region.name;
  const predictedMatchIds = new Set(
    [...groupAlphaMatches, ...groupOmegaMatches]
      .filter(isPredicted)
      .map((match) => match.id),
  );
  const hasPredictions = predictedMatchIds.size > 0;

  const groups = [
    {
      name: "Group Alpha",
      standings: groupAlphaStandings,
      matches: groupAlphaMatches,
      predictionCount: groupAlphaPredictionCount,
    },
    {
      name: "Group Omega",
      standings: groupOmegaStandings,
      matches: groupOmegaMatches,
      predictionCount: groupOmegaPredictionCount,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        selectedRegion={selectedRegion}
        onRegionChange={handleRegionChange}
        onShareLink={handleShareLink}
        onContactClick={() => setShowContactModal(true)}
      />

      <div
        className="relative overflow-hidden border-b border-rule bg-well"
        style={{ "--region-tint": region.tint } as React.CSSProperties}
      >
        <div aria-hidden className="region-wash absolute inset-0" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-8 pb-7 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:pt-12">
          <div>
            <h1 className="font-compressed text-[64px] leading-[0.85] uppercase sm:text-[96px]">
              {regionName}
            </h1>
            <p className="mt-3 text-base text-bone/80">
              Stage 2 group stage, VCT 2025
            </p>
          </div>

          <div className="lg:max-w-sm lg:text-right">
            <div
              role="group"
              aria-label="Results mode"
              className="inline-flex bg-ink p-1"
            >
              <button
                type="button"
                aria-pressed={!isResimulating}
                onClick={handleViewCompleted}
                className={`h-9 cursor-pointer px-4 text-sm font-semibold transition-colors ${
                  !isResimulating
                    ? "bg-raised text-bone"
                    : "text-steel hover:text-bone"
                }`}
              >
                Final standings
              </button>
              <button
                type="button"
                aria-pressed={isResimulating}
                onClick={handleEnterSimulation}
                className={`h-9 cursor-pointer px-4 text-sm font-semibold transition-colors ${
                  isResimulating
                    ? "bg-raised text-bone"
                    : "text-steel hover:text-bone"
                }`}
              >
                Simulate from week 1
              </button>
            </div>
            <p className="mt-3 text-sm text-steel">
              {isResimulating
                ? "Put in your predictions! Predicted maps count as 13–7"
                : "Switch to simulation to play out what-ifs"}
            </p>
            {hasPredictions && (
              <button
                type="button"
                onClick={handleResetAll}
                className="mt-2 cursor-pointer text-sm font-semibold text-bone underline decoration-rule underline-offset-4 transition-colors hover:decoration-bone"
              >
                Clear {regionName} predictions
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        {loading ? (
          <div
            role="status"
            className="flex items-center gap-3 py-24 text-steel"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            Loading {regionName} standings…
          </div>
        ) : teams.length === 0 ? (
          <div className="max-w-md py-24">
            <h2 className="font-compressed text-3xl leading-none">
              Standings didn&rsquo;t load
            </h2>
            <p className="mt-3 text-sm text-bone/80">
              {regionName} team data isn&rsquo;t available right now. Refresh
              the page in a minute to try again.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-8">
            {groups.map((group) => (
              <div key={group.name} className="@container min-w-0 space-y-6">
                <StandingsTable
                  title={group.name}
                  standings={group.standings}
                  predictionCount={group.predictionCount}
                />
                <GroupMatches
                  title={`${group.name} matches`}
                  matches={group.matches}
                  predictedMatchIds={predictedMatchIds}
                  onMatchScoreChange={handleMatchScoreChange}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-rule bg-well">
        <div className="mx-auto max-w-7xl space-y-3 px-4 py-8 text-xs leading-relaxed text-steel sm:px-6">
          <p className="text-sm text-bone/80">Made by Ryan Zhao</p>
          <p className="max-w-3xl">
            VCT Standings isn&rsquo;t endorsed by Riot Games and doesn&rsquo;t
            reflect the views or opinions of Riot Games or anyone officially
            involved in producing or managing Riot Games properties. Riot Games,
            and all associated properties are trademarks or registered
            trademarks of Riot Games, Inc.
          </p>
        </div>
      </footer>

      <Notification
        message={notification.message}
        type={notification.type}
        isVisible={notification.isVisible}
        onClose={() =>
          setNotification((prev) => ({ ...prev, isVisible: false }))
        }
      />

      <ContactModal
        isOpen={showContactModal}
        onClose={() => setShowContactModal(false)}
      />

      <EndOfSeasonModal
        isOpen={showEndOfSeasonModal}
        onClose={() => setShowEndOfSeasonModal(false)}
        onViewCompleted={handleViewCompleted}
        onResimulate={handleResimulate}
      />
    </div>
  );
}
