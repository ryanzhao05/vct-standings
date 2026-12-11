import Image from "next/image";
import Link from "next/link";
import { Mail, Share2 } from "lucide-react";
import RegionTabs, { type Region } from "./RegionTabs";

interface HeaderProps {
  selectedRegion: Region;
  onRegionChange: (region: Region) => void;
  onShareLink: () => void;
  onContactClick: () => void;
}

export default function Header({
  selectedRegion,
  onRegionChange,
  onShareLink,
  onContactClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-well/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-stretch px-4 sm:px-6 lg:flex-nowrap">
        <Link
          href="/"
          className="flex h-14 items-center gap-2.5 pr-4 sm:pr-6"
          aria-label="VCT Standings home"
        >
          <Image src="/vct_logo.png" alt="" width={28} height={28} priority />
          <span className="font-compressed text-2xl leading-none tracking-wide uppercase">
            VCT Standings
          </span>
        </Link>

        <div className="order-last -mx-4 h-12 w-[calc(100%+2rem)] border-t border-rule sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-2 lg:order-none lg:mx-0 lg:h-14 lg:w-auto lg:border-t-0 lg:px-0">
          <RegionTabs
            selectedRegion={selectedRegion}
            onRegionChange={onRegionChange}
          />
        </div>

        <div className="ml-auto flex h-14 items-center gap-2">
          <button
            type="button"
            onClick={onContactClick}
            className="flex h-9 cursor-pointer items-center gap-2 px-2 text-sm font-semibold text-steel transition-colors hover:text-bone sm:px-3"
          >
            <Mail className="h-4 w-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Contact</span>
          </button>
          <button
            type="button"
            onClick={onShareLink}
            className="notched flex h-9 cursor-pointer items-center gap-2 bg-brand pr-5 pl-4 text-sm font-semibold text-ink transition-colors hover:bg-[#ff6b77]"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            <span>
              Share<span className="hidden sm:inline"> predictions</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
