const ANILIST_URL = 'https://graphql.anilist.co';

export interface AnimeTitle {
  romaji: string;
  english: string | null;
  native: string;
}

export interface AnimeCoverImage {
  extraLarge: string;
  large: string;
  color: string | null;
}

export interface AnimeMedia {
  id: number;
  idMal: number | null;
  title: AnimeTitle;
  coverImage: AnimeCoverImage;
  bannerImage: string | null;
  genres: string[];
  averageScore: number | null;
  episodes: number | null;
  status: 'FINISHED' | 'RELEASING' | 'NOT_YET_RELEASED' | 'CANCELLED' | 'HIATUS';
  description?: string;
  startDate?: { year: number; month: number; day: number };
  duration?: number;
  season?: string;
  seasonYear?: number;
  format?: string;
  countryOfOrigin?: string;
  nextAiringEpisode?: {
    airingAt: number;
    timeUntilAiring: number;
    episode: number;
  } | null;
  studios?: {
    edges: Array<{
      node: {
        name: string;
      };
    }>;
  };
  relations?: {
    edges: Array<{
      relationType: string;
      node: {
        id: number;
        idMal: number | null;
        title: { romaji: string; english: string | null };
        coverImage: { large: string };
        type: string;
        status: string;
      };
    }>;
  };
  recommendations?: {
    edges: Array<{
      node: {
        mediaRecommendation: {
          id: number;
          idMal: number | null;
          title: { romaji: string; english: string | null };
          coverImage: { large: string };
          type: string;
          status: string;
        } | null;
      };
    }>;
  };
  trailer?: {
    id: string;
    site: string;
    thumbnail: string;
  } | null;
}

export interface AiringSchedule {
  episode: number;
  airingAt: number;
  media: AnimeMedia;
}

async function fetchAniList<T>(query: string, variables?: Record<string, any>): Promise<T> {
  const res = await fetch(ANILIST_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({ query, variables })
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.errors?.[0]?.message || 'GraphQL request failed');
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(json.errors[0]?.message || 'GraphQL error');
  }
  return json.data;
}

export async function getHomeData(): Promise<{
  trending: { media: AnimeMedia[] };
  popular: { media: AnimeMedia[] };
  topRated: { media: AnimeMedia[] };
  airing: { airingSchedules: AiringSchedule[] };
}> {
  const now = Math.floor(Date.now() / 1000);
  const twoDaysAgo = now - 172800;

  const query = `
    query ($start: Int) {
      trending: Page (page: 1, perPage: 10) {
        media (sort: TRENDING_DESC, type: ANIME) {
          id idMal
          title { romaji english native }
          coverImage { extraLarge large color }
          bannerImage genres averageScore episodes status format countryOfOrigin
          nextAiringEpisode { airingAt timeUntilAiring episode }
        }
      }
      popular: Page (page: 1, perPage: 10) {
        media (sort: POPULARITY_DESC, type: ANIME) {
          id idMal
          title { romaji english native }
          coverImage { extraLarge large color }
          bannerImage genres averageScore episodes status format countryOfOrigin
        }
      }
      topRated: Page (page: 1, perPage: 10) {
        media (sort: SCORE_DESC, type: ANIME, averageScore_greater: 70) {
          id idMal
          title { romaji english native }
          coverImage { extraLarge large color }
          bannerImage genres averageScore episodes status format countryOfOrigin
        }
      }
      airing: Page (page: 1, perPage: 10) {
        airingSchedules (airingAt_greater: $start, sort: TIME_DESC) {
          episode airingAt
          media {
            id idMal
            title { romaji english native }
            coverImage { extraLarge large color }
            bannerImage genres averageScore status format countryOfOrigin
          }
        }
      }
    }
  `;

  return fetchAniList(query, { start: twoDaysAgo });
}

export interface SearchFilters {
  search?: string | null;
  page?: number;
  genres?: string[];
  tags?: string[];
  sort?: string;
  format?: string;
  status?: string;
  season?: string;
  seasonYear?: number;
  countryOfOrigin?: string;
  isAdult?: boolean;
}

export async function searchAnime(filters: SearchFilters = {}): Promise<{
  Page: {
    pageInfo: { total: number; hasNextPage: boolean; currentPage: number };
    media: AnimeMedia[];
  };
}> {
  const {
    search,
    page = 1,
    genres,
    tags,
    sort = 'POPULARITY_DESC',
    format,
    status,
    season,
    seasonYear,
    countryOfOrigin,
  } = filters;

  // Build dynamic media arguments
  const mediaArgs: string[] = ['type: ANIME'];
  const queryVarDefs: string[] = ['$page: Int'];
  const variables: Record<string, any> = { page };

  if (search && search.trim() !== '') {
    mediaArgs.push('search: $search');
    queryVarDefs.push('$search: String');
    variables.search = search.trim();
  }
  if (genres && genres.length > 0) {
    mediaArgs.push('genre_in: $genres');
    queryVarDefs.push('$genres: [String]');
    variables.genres = genres;
  }
  if (tags && tags.length > 0) {
    mediaArgs.push('tag_in: $tags');
    queryVarDefs.push('$tags: [String]');
    variables.tags = tags;
  }
  if (format) {
    mediaArgs.push('format: $format');
    queryVarDefs.push('$format: MediaFormat');
    variables.format = format;
  }
  if (status) {
    mediaArgs.push('status: $status');
    queryVarDefs.push('$status: MediaStatus');
    variables.status = status;
  }
  if (season) {
    mediaArgs.push('season: $season');
    queryVarDefs.push('$season: MediaSeason');
    variables.season = season;
  }
  if (seasonYear) {
    mediaArgs.push('seasonYear: $seasonYear');
    queryVarDefs.push('$seasonYear: Int');
    variables.seasonYear = seasonYear;
  }
  if (countryOfOrigin) {
    mediaArgs.push('countryOfOrigin: $countryOfOrigin');
    queryVarDefs.push('$countryOfOrigin: CountryCode');
    variables.countryOfOrigin = countryOfOrigin;
  }
  if (sort) {
    mediaArgs.push('sort: $sort');
    queryVarDefs.push('$sort: [MediaSort]');
    variables.sort = [sort];
  }

  const query = `
    query (${queryVarDefs.join(', ')}) {
      Page (page: $page, perPage: 24) {
        pageInfo { total hasNextPage currentPage }
        media (${mediaArgs.join(', ')}) {
          id idMal
          title { romaji english native }
          coverImage { extraLarge large color }
          genres averageScore episodes status format countryOfOrigin seasonYear season
        }
      }
    }
  `;

  return fetchAniList(query, variables);
}

export async function getAnimeDetail(id: number): Promise<{ Media: AnimeMedia }> {
  const query = `
    query ($id: Int) {
      Media (id: $id) {
        id idMal
        title { romaji english native }
        coverImage { extraLarge large color }
        bannerImage
        startDate { year month day }
        description season seasonYear type format status episodes duration
        genres averageScore countryOfOrigin
        nextAiringEpisode { airingAt timeUntilAiring episode }
        studios(isMain: true) {
          edges { node { name } }
        }
        relations {
          edges {
            relationType
            node {
              id idMal
              title { romaji english }
              coverImage { large }
              type status
            }
          }
        }
        recommendations (perPage: 6, sort: [RATING_DESC]) {
          edges {
            node {
              mediaRecommendation {
                id idMal
                title { romaji english }
                coverImage { large }
                type status
              }
            }
          }
        }
        trailer { id site thumbnail }
      }
    }
  `;

  return fetchAniList(query, { id });
}

// All official AniList genres
export const OFFICIAL_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Ecchi', 'Fantasy',
  'Horror', 'Mahou Shoujo', 'Mecha', 'Music', 'Mystery', 'Psychological',
  'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller'
];

// All tags that can be used as filters
export const ALL_TAGS = [
  'Action', 'Adult Cast', 'Adventure', 'Anthropomorphic', 'Avant Garde',
  'Award Winning', 'CGDCT', 'Childcare', 'Combat Sports', 'Comedy',
  'Delinquents', 'Detective', 'Drama', 'Ecchi', 'Educational', 'Erotica',
  'Fantasy', 'Gag Humor', 'Gore', 'Gourmet', 'Harem', 'High Stakes Game',
  'Historical', 'Horror', 'Idols (Female)', 'Idols (Male)', 'Isekai',
  'Iyashikei', 'Josei', 'Kids', 'Love Polygon', 'Mahou Shoujo',
  'Martial Arts', 'Mecha', 'Medical', 'Military', 'Music', 'Mystery',
  'Mythology', 'Organized Crime', 'Otaku Culture', 'Parody',
  'Performing Arts', 'Pets', 'Psychological', 'Racing', 'Reincarnation',
  'Romance', 'Reverse Harem', 'Romantic Subtext', 'Samurai', 'School',
  'Sci-Fi', 'Seinen', 'Shoujo', 'Shounen', 'Showbiz', 'Slice of Life',
  'Space', 'Sports', 'Strategy Game', 'Super Power', 'Supernatural',
  'Survival', 'Suspense', 'Team Sports', 'Time Travel', 'Urban Fantasy',
  'Vampire', 'Video Game', 'Villainess', 'Visual Arts', 'Workplace'
];

export const FORMAT_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'TV', label: 'TV Series' },
  { value: 'TV_SHORT', label: 'TV Short' },
  { value: 'MOVIE', label: 'Movie' },
  { value: 'OVA', label: 'OVA' },
  { value: 'ONA', label: 'ONA' },
  { value: 'SPECIAL', label: 'Special' },
  { value: 'MUSIC', label: 'Music' },
];

export const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'RELEASING', label: 'Airing' },
  { value: 'FINISHED', label: 'Completed' },
  { value: 'NOT_YET_RELEASED', label: 'Upcoming' },
  { value: 'HIATUS', label: 'Hiatus' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const SEASON_OPTIONS = [
  { value: '', label: 'All Seasons' },
  { value: 'WINTER', label: 'Winter' },
  { value: 'SPRING', label: 'Spring' },
  { value: 'SUMMER', label: 'Summer' },
  { value: 'FALL', label: 'Fall' },
];

export const COUNTRY_OPTIONS = [
  { value: '', label: 'All Countries' },
  { value: 'JP', label: '🇯🇵 Japan' },
  { value: 'CN', label: '🇨🇳 China' },
  { value: 'KR', label: '🇰🇷 Korea' },
];

export const SORT_OPTIONS = [
  { value: 'POPULARITY_DESC', label: 'Popularity' },
  { value: 'TRENDING_DESC', label: 'Trending' },
  { value: 'SCORE_DESC', label: 'Top Rated' },
  { value: 'START_DATE_DESC', label: 'Newest' },
  { value: 'UPDATED_AT_DESC', label: 'Recently Updated' },
  { value: 'TITLE_ROMAJI', label: 'A-Z' },
  { value: 'EPISODES_DESC', label: 'Most Episodes' },
];

export const CURRENT_YEAR = new Date().getFullYear();
export const YEAR_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Years' },
  ...Array.from({ length: CURRENT_YEAR - 1960 + 1 }, (_, i) => {
    const year = CURRENT_YEAR - i;
    return { value: String(year), label: String(year) };
  })
];

// Kept for legacy compatibility
export const FILTER_COLUMNS: string[][] = [
  ALL_TAGS.slice(0, 20),
  ALL_TAGS.slice(20, 40),
  ALL_TAGS.slice(40, 60),
  ALL_TAGS.slice(60),
];
