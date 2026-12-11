"use client";

import Dialog from "./Dialog";

interface EndOfSeasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onViewCompleted: () => void;
  onResimulate: () => void;
}

export default function EndOfSeasonModal({
  isOpen,
  onClose,
  onViewCompleted,
  onResimulate,
}: EndOfSeasonModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="🏆 VCT Stage 2 Complete 🏆"
      description={
        <>
          <p>
            Thank you to the 20,000+ fans who have used VCT Standings
            throughout this season, the group standings are now complete!
          </p>
          <p>
            While the split is over, you can still jump back to week 1 and
            explore &ldquo;what if&rdquo; scenarios.
          </p>
          <p>
            I have various improvements that I will be making to VCT Standings
            in the near future, so stay tuned for the next split!
          </p>
          <p>
            In the mean time, feel free to contact me with the
            &ldquo;Contact&rdquo; button in the header :)
          </p>
        </>
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button
          type="button"
          onClick={onViewCompleted}
          className="notched h-11 flex-1 cursor-pointer bg-brand px-5 text-sm font-semibold text-ink transition-colors hover:bg-[#ff6b77]"
        >
          View final standings
        </button>
        <button
          type="button"
          onClick={onResimulate}
          className="h-11 flex-1 cursor-pointer bg-raised px-5 text-sm font-semibold text-bone transition-colors hover:bg-rule"
        >
          Simulate from week 1
        </button>
      </div>
    </Dialog>
  );
}
