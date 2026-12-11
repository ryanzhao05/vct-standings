import Image from "next/image";

export type Region = "americas" | "emea" | "pacific" | "china";

// `tint` is the dominant color of each region's icon, used for the title gradient.
export const REGIONS: readonly {
  id: Region;
  name: string;
  icon: string;
  tint: string;
}[] = [
  { id: "americas", name: "Americas", icon: "/vct_icons/americas.png", tint: "#ff570c" },
  { id: "emea", name: "EMEA", icon: "/vct_icons/emea.png", tint: "#d5ff1d" },
  { id: "pacific", name: "Pacific", icon: "/vct_icons/pacific.png", tint: "#01d2d7" },
  { id: "china", name: "China", icon: "/vct_icons/china.png", tint: "#e73056" },
];

interface RegionTabsProps {
  selectedRegion: Region;
  onRegionChange: (region: Region) => void;
}

export default function RegionTabs({
  selectedRegion,
  onRegionChange,
}: RegionTabsProps) {
  return (
    <nav aria-label="Region" className="flex h-full overflow-x-auto">
      {REGIONS.map((region) => {
        const isActive = selectedRegion === region.id;
        return (
          <button
            key={region.id}
            type="button"
            onClick={() => onRegionChange(region.id)}
            aria-current={isActive ? "page" : undefined}
            className={`relative flex shrink-0 cursor-pointer items-center gap-2 px-3 text-sm font-semibold transition-colors sm:px-4 ${
              isActive ? "text-bone" : "text-steel hover:text-bone"
            }`}
          >
            <Image
              src={region.icon}
              alt=""
              width={18}
              height={18}
              className={`h-[18px] w-[18px] transition-opacity ${
                isActive ? "opacity-100" : "opacity-60"
              }`}
            />
            {region.name}
            <span
              aria-hidden
              className={`absolute inset-x-3 bottom-0 h-[3px] bg-brand transition-transform duration-200 sm:inset-x-4 ${
                isActive ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
