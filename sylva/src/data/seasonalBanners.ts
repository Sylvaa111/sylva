import bannerSummerOcean from '../assets/images/banner_summer_ocean_1798374290814.jpg';
import bannerSpringBreeze from '../assets/images/banner_spring_breeze_1798374291311.jpg';
import bannerAutumnCoast from '../assets/images/banner_autumn_coast_1798374290654.jpg';
import bannerWinterHarbor from '../assets/images/banner_winter_harbor_1798374292907.jpg';
import cardNotebooksHd from '../assets/images/card_notebooks_hd_1798374291039.jpg';
import cardSnapshotHd from '../assets/images/card_snapshot_hd_1798374294672.jpg';
import { PlannerSettings, SeasonName } from '../types';
import { isSafeImageUrl } from '../utils/image';

export const SEASON_ORDER: SeasonName[] = ['Spring', 'Summer', 'Autumn', 'Winter'];

export interface SeasonalBannerMeta {
  season: SeasonName;
  url: string;
  label: string;
  description: string;
  objectPosition: string;
}

export const SEASONAL_BANNERS: Record<SeasonName, SeasonalBannerMeta> = {
  Spring: {
    season: 'Spring',
    url: bannerSpringBreeze,
    label: 'Spring Bay Breeze',
    description: 'Cherry blossoms & sunlit coastal window',
    objectPosition: 'center 52%',
  },
  Summer: {
    season: 'Summer',
    url: bannerSummerOcean,
    label: 'Ocean Breeze Terrace',
    description: 'Turquoise waves, sea breeze & desk',
    objectPosition: 'center 56%',
  },
  Autumn: {
    season: 'Autumn',
    url: bannerAutumnCoast,
    label: 'Golden Coast Window',
    description: 'Crisp ginkgo leaves & sapphire bay',
    objectPosition: 'center 54%',
  },
  Winter: {
    season: 'Winter',
    url: bannerWinterHarbor,
    label: 'Crystal Winter Harbor',
    description: 'Snow-dusted cliffs & teal sea clarity',
    objectPosition: 'center 50%',
  },
};

export const HD_BANNER_LIST: SeasonalBannerMeta[] = SEASON_ORDER.map(
  (season) => SEASONAL_BANNERS[season]
);

export const NOTEBOOKS_CARD_IMAGE_HD = cardNotebooksHd;
export const SNAPSHOT_FALLBACK_IMAGE_HD = cardSnapshotHd;

export function getNextSeason(current: SeasonName): SeasonName {
  const idx = SEASON_ORDER.indexOf(current);
  return SEASON_ORDER[(idx + 1) % SEASON_ORDER.length];
}

export function resolveHomeBanner(settings: PlannerSettings): SeasonalBannerMeta {
  const seasonMeta = SEASONAL_BANNERS[settings.season] ?? SEASONAL_BANNERS.Summer;
  const saved = settings.homeBanner?.trim();

  if (!saved || saved.startsWith('/assets/aistudio/')) {
    return seasonMeta;
  }

  const matched = HD_BANNER_LIST.find((b) => b.url === saved);
  if (matched) return matched;

  if (isSafeImageUrl(saved)) {
    return {
      season: settings.season,
      url: saved,
      label: 'Custom Banner',
      description: 'Your uploaded banner scene',
      objectPosition: 'center 48%',
    };
  }

  return seasonMeta;
}
