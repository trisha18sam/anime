import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, X, ChevronDown, LayoutGrid, Grid3X3, List, SlidersHorizontal } from 'lucide-react';
import { searchAnime, ALL_TAGS, OFFICIAL_GENRES, FORMAT_OPTIONS, STATUS_OPTIONS, SEASON_OPTIONS, COUNTRY_OPTIONS, SORT_OPTIONS, YEAR_OPTIONS } from '../api/anilist';
import type { AnimeMedia } from '../api/anilist';
import { AnimeCard } from './AnimeCard';
import { DetailsModal } from './DetailsModal';
import { useApp } from '../App';

type GridSize = 'large' | 'medium' | 'list';

// ── Dropdown Component ──────────────────────────────────────
interface DropdownProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}

const Dropdown: React.FC<DropdownProps> = ({ label, value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '8px 12px', minWidth: '130px',
          backgroundColor: value ? 'rgba(249, 115, 22, 0.12)' : 'var(--bg-secondary)',
          border: `1px solid ${value ? 'var(--accent-orange)' : 'var(--glass-border)'}`,
          color: value ? 'var(--accent-orange)' : 'var(--text-muted)',
          borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500,
          transition: 'var(--transition-smooth)', whiteSpace: 'nowrap',
          fontFamily: 'inherit'
        }}
      >
        <span style={{ flexGrow: 1, textAlign: 'left' }}>{selected?.label || label}</span>
        <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 200 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 201,
            backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
            borderRadius: '10px', minWidth: '160px', maxHeight: '260px', overflowY: 'auto',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)', padding: '4px'
          }} className="no-scrollbar">
            {options.map(opt => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false); }}
                style={{
                  display: 'block', width: '100%', textAlign: 'left',
                  padding: '8px 12px', background: 'none',
                  backgroundColor: opt.value === value ? 'rgba(249, 115, 22, 0.15)' : 'none',
                  color: opt.value === value ? 'var(--accent-orange)' : 'var(--text-muted)',
                  border: 'none', cursor: 'pointer', fontSize: '0.85rem',
                  borderRadius: '6px', transition: 'var(--transition-smooth)',
                  fontFamily: 'inherit'
                }}
                onMouseEnter={e => { if (opt.value !== value) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = 'var(--text-main)'; }}
                onMouseLeave={e => { if (opt.value !== value) { e.currentTarget.style.backgroundColor = 'none'; e.currentTarget.style.color = 'var(--text-muted)'; } }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ── Genre Dropdown with multi-select ───────────────────────
interface GenreDropdownProps {
  selected: string[];
  onChange: (genres: string[]) => void;
}

const GenreDropdown: React.FC<GenreDropdownProps> = ({ selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const allGenres = [...new Set([...OFFICIAL_GENRES, ...ALL_TAGS])].sort();

  const toggle = (genre: string) => {
    onChange(selected.includes(genre) ? selected.filter(g => g !== genre) : [...selected, genre]);
  };

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '8px 12px', minWidth: '130px',
          backgroundColor: selected.length > 0 ? 'rgba(249, 115, 22, 0.12)' : 'var(--bg-secondary)',
          border: `1px solid ${selected.length > 0 ? 'var(--accent-orange)' : 'var(--glass-border)'}`,
          color: selected.length > 0 ? 'var(--accent-orange)' : 'var(--text-muted)',
          borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 500,
          transition: 'var(--transition-smooth)', whiteSpace: 'nowrap', fontFamily: 'inherit'
        }}
      >
        <span style={{ flexGrow: 1, textAlign: 'left' }}>
          {selected.length === 0 ? 'Genre' : selected.length === 1 ? selected[0] : `${selected.length} genres`}
        </span>
        <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s ease', flexShrink: 0 }} />
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 200 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 201,
            backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
            borderRadius: '10px', width: '280px', maxHeight: '380px', overflowY: 'auto',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)', padding: '8px'
          }} className="no-scrollbar">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px 10px', borderBottom: '1px solid var(--glass-border)', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>{selected.length} selected</span>
              {selected.length > 0 && (
                <button onClick={() => onChange([])} style={{ background: 'none', border: 'none', color: 'var(--accent-orange)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600 }}>Clear all</button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' }}>
              {allGenres.map(genre => {
                const isActive = selected.includes(genre);
                return (
                  <button
                    key={genre}
                    onClick={() => toggle(genre)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '7px 10px', background: 'none',
                      backgroundColor: isActive ? 'rgba(249, 115, 22, 0.2)' : 'transparent',
                      color: isActive ? 'var(--accent-orange)' : 'var(--text-muted)',
                      border: `1px solid ${isActive ? 'rgba(249, 115, 22, 0.4)' : 'transparent'}`,
                      cursor: 'pointer', fontSize: '0.8rem', textAlign: 'left',
                      borderRadius: '6px', transition: 'var(--transition-smooth)', fontFamily: 'inherit'
                    }}
                  >
                    <span style={{ width: '14px', height: '14px', borderRadius: '3px', border: `1px solid ${isActive ? 'var(--accent-orange)' : 'var(--glass-border)'}`, backgroundColor: isActive ? 'var(--accent-orange)' : 'transparent', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {isActive && <span style={{ width: '6px', height: '6px', borderRadius: '1px', backgroundColor: '#0a0a0e' }} />}
                    </span>
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ── Main Browse Page ────────────────────────────────────────
export const BrowsePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useApp();

  // Filter state (synchronized with URL params)
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() => {
    const g = searchParams.get('genres');
    return g ? g.split(',') : [];
  });
  const [country, setCountry] = useState(searchParams.get('country') || '');
  const [season, setSeason] = useState(searchParams.get('season') || '');
  const [year, setYear] = useState(searchParams.get('year') || '');
  const [type, setType] = useState(searchParams.get('type') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'POPULARITY_DESC');
  const [gridSize, setGridSize] = useState<GridSize>('medium');

  const [results, setResults] = useState<AnimeMedia[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [selectedAnimeId, setSelectedAnimeId] = useState<number | null>(null);

  const hasFilters = selectedGenres.length > 0 || country || season || year || type || status || search;

  const doSearch = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const data = await searchAnime({
        search: search || null,
        page,
        genres: selectedGenres.length > 0 ? selectedGenres : undefined,
        countryOfOrigin: country || undefined,
        season: season || undefined,
        seasonYear: year ? parseInt(year) : undefined,
        format: type || undefined,
        status: status || undefined,
        sort: sort || 'POPULARITY_DESC',
      });
      if (page === 1) {
        setResults(data.Page.media);
      } else {
        setResults(prev => [...prev, ...data.Page.media]);
      }
      setTotalItems(data.Page.pageInfo.total);
      setHasNextPage(data.Page.pageInfo.hasNextPage);
      setCurrentPage(data.Page.pageInfo.currentPage);
    } catch (err) {
      console.error('Browse search failed:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedGenres, country, season, year, type, status, sort]);

  // Initial load and re-search when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      doSearch(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [doSearch]);

  // Sync URL params
  useEffect(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (selectedGenres.length > 0) params.genres = selectedGenres.join(',');
    if (country) params.country = country;
    if (season) params.season = season;
    if (year) params.year = year;
    if (type) params.type = type;
    if (status) params.status = status;
    if (sort && sort !== 'POPULARITY_DESC') params.sort = sort;
    setSearchParams(params, { replace: true });
  }, [search, selectedGenres, country, season, year, type, status, sort]);

  const clearAll = () => {
    setSearch(''); setSelectedGenres([]); setCountry(''); setSeason('');
    setYear(''); setType(''); setStatus(''); setSort('POPULARITY_DESC');
  };

  const handlePlayEpisode = (anime: AnimeMedia, ep: number) => {
    setSelectedAnimeId(null);
    navigate(`/watch/${anime.id}/${ep}`, { state: { anime } });
  };

  const cardSizes: Record<GridSize, string> = {
    large: 'repeat(auto-fill, minmax(200px, 1fr))',
    medium: 'repeat(auto-fill, minmax(165px, 1fr))',
    list: '1fr',
  };

  const SORT_OPTIONS_LOCAL = [
    { value: 'POPULARITY_DESC', label: 'Most Popular' },
    { value: 'TRENDING_DESC', label: 'Trending' },
    { value: 'SCORE_DESC', label: 'Top Rated' },
    { value: 'START_DATE_DESC', label: 'Newest' },
    { value: 'UPDATED_AT_DESC', label: 'Recently Updated' },
    { value: 'TITLE_ROMAJI', label: 'A-Z' },
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', gap: '0', minHeight: 'calc(100vh - 64px)' }}>
      {/* ── Main Content ── */}
      <div style={{ flexGrow: 1, padding: '28px 5% 60px' }}>
        {/* Page Title */}
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '4px' }}>
            Advanced Anime Filter
            <span style={{ color: 'var(--accent-orange)' }}> — Find Your Perfect Series</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Use filters to discover anime matching your mood and taste</p>
        </div>

        {/* Filter Bar — Row 1 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '10px' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', flexGrow: 1, minWidth: '180px', maxWidth: '240px' }}>
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '8px 30px 8px 12px',
                backgroundColor: 'var(--bg-secondary)',
                border: `1px solid ${search ? 'var(--accent-orange)' : 'var(--glass-border)'}`,
                borderRadius: '8px', color: 'var(--text-main)', fontSize: '0.85rem',
                outline: 'none', transition: 'var(--transition-smooth)', fontFamily: 'inherit'
              }}
              onFocus={e => e.target.style.borderColor = 'var(--accent-orange)'}
              onBlur={e => e.target.style.borderColor = search ? 'var(--accent-orange)' : 'var(--glass-border)'}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={13} />
              </button>
            )}
          </div>

          <GenreDropdown selected={selectedGenres} onChange={setSelectedGenres} />
          <Dropdown label="Country" value={country} options={COUNTRY_OPTIONS} onChange={setCountry} />
          <Dropdown label="Season" value={season} options={SEASON_OPTIONS} onChange={setSeason} />
          <Dropdown label="Year" value={year} options={YEAR_OPTIONS} onChange={setYear} />
          <Dropdown label="Type" value={type} options={FORMAT_OPTIONS} onChange={setType} />
        </div>

        {/* Filter Bar — Row 2 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '20px' }}>
          <Dropdown label="Status" value={status} options={STATUS_OPTIONS} onChange={setStatus} />
          <Dropdown label="Sort By" value={sort} options={SORT_OPTIONS_LOCAL} onChange={setSort} />

          {hasFilters && (
            <button onClick={clearAll} style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '8px 14px', backgroundColor: 'rgba(249, 115, 22, 0.15)',
              border: '1px solid var(--accent-orange)', color: 'var(--accent-orange)',
              borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600,
              fontFamily: 'inherit', transition: 'var(--transition-smooth)'
            }}>
              <X size={14} /> Clear Filters
            </button>
          )}

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '4px', background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '3px' }}>
            {([['large', LayoutGrid], ['medium', Grid3X3], ['list', List]] as [GridSize, any][]).map(([size, Icon]) => (
              <button
                key={size}
                onClick={() => setGridSize(size)}
                style={{
                  background: gridSize === size ? 'var(--accent-gradient)' : 'none',
                  color: gridSize === size ? '#0a0a0e' : 'var(--text-muted)',
                  border: 'none', padding: '5px 8px', borderRadius: '5px',
                  cursor: 'pointer', transition: 'var(--transition-smooth)'
                }}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>

        {/* Active Filter Tags */}
        {selectedGenres.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
            {selectedGenres.map(genre => (
              <span key={genre} style={{
                display: 'inline-flex', alignItems: 'center', gap: '5px',
                padding: '3px 10px', backgroundColor: 'rgba(249, 115, 22, 0.15)',
                border: '1px solid rgba(249, 115, 22, 0.4)', color: 'var(--accent-orange)',
                borderRadius: '20px', fontSize: '0.78rem', fontWeight: 600
              }}>
                {genre}
                <button onClick={() => setSelectedGenres(g => g.filter(x => x !== genre))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '0', lineHeight: 1, display: 'flex' }}>
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Result Count */}
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
          {loading ? 'Searching...' : `${totalItems.toLocaleString()} anime found`}
        </p>

        {/* Results Grid */}
        {loading && results.length === 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: cardSizes[gridSize], gap: '20px' }}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} style={{ height: gridSize === 'list' ? '90px' : '310px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', animation: 'pulseGlow 1.5s infinite ease-in-out' }} />
            ))}
          </div>
        ) : results.length > 0 ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: cardSizes[gridSize], gap: '20px' }}>
              {results.map(anime => (
                gridSize === 'list' ? (
                  <ListItem key={anime.id} anime={anime} language={language}
                    onClick={() => setSelectedAnimeId(anime.id)}
                    onPlay={() => navigate(`/watch/${anime.id}/1`, { state: { anime } })}
                  />
                ) : (
                  <AnimeCard key={anime.id} anime={anime} language={language}
                    onClick={a => setSelectedAnimeId(a.id)}
                    onPlayClick={a => navigate(`/watch/${a.id}/1`, { state: { anime: a } })}
                  />
                )
              ))}
            </div>

            {hasNextPage && (
              <div style={{ textAlign: 'center', marginTop: '36px' }}>
                <button
                  onClick={() => doSearch(currentPage + 1)}
                  disabled={loading}
                  className="btn-secondary"
                  style={{ padding: '12px 32px', fontSize: '0.95rem' }}
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        ) : !loading && (
          <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
            <SlidersHorizontal size={48} strokeWidth={1} style={{ marginBottom: '15px', color: 'rgba(255,255,255,0.1)' }} />
            <p style={{ fontSize: '1.1rem', marginBottom: '8px' }}>No anime found matching your filters.</p>
            <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>Try adjusting or clearing your filters.</p>
            <button className="btn-primary" onClick={clearAll}>Clear Filters</button>
          </div>
        )}
      </div>

      {/* ── Right Sidebar: Top Rated ── */}
      <div style={{ width: '260px', flexShrink: 0, padding: '28px 16px 60px 0', display: 'none' }} className="browse-sidebar">
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px' }}>🏆 Top Rated</h3>
      </div>

      {selectedAnimeId !== null && (
        <DetailsModal animeId={selectedAnimeId} onClose={() => setSelectedAnimeId(null)}
          onPlayEpisode={handlePlayEpisode} onLoadAnimeId={id => setSelectedAnimeId(id)} language={language} />
      )}
    </div>
  );
};

// ── List Item View ──────────────────────────────────────────
const ListItem: React.FC<{ anime: AnimeMedia; language: 'en'|'jp'; onClick: () => void; onPlay: () => void }> = ({ anime, language, onClick, onPlay }) => {
  const title = language === 'jp' ? (anime.title.native || anime.title.romaji) : (anime.title.english || anime.title.romaji);
  return (
    <div className="glass-card" style={{ display: 'flex', gap: '14px', padding: '12px', borderRadius: 'var(--border-radius-md)', cursor: 'pointer' }} onClick={onClick}>
      <img src={anime.coverImage.large} alt={title} style={{ width: '55px', height: '78px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px', overflow: 'hidden' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: 600, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' }}>{title}</h4>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {anime.format && <span style={{ backgroundColor: 'var(--bg-tertiary)', padding: '2px 7px', borderRadius: '4px' }}>{anime.format}</span>}
          {anime.averageScore && <span>⭐ {(anime.averageScore / 10).toFixed(1)}</span>}
          {anime.episodes && <span>{anime.episodes} eps</span>}
          <span style={{ color: anime.status === 'RELEASING' ? '#22c55e' : 'var(--text-muted)' }}>{anime.status}</span>
        </div>
        {anime.genres && <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {anime.genres.slice(0, 3).map(g => <span key={g} style={{ fontSize: '0.7rem', padding: '1px 6px', backgroundColor: 'rgba(249,115,22,0.1)', color: 'var(--accent-orange)', borderRadius: '10px' }}>{g}</span>)}
        </div>}
      </div>
      <button onClick={e => { e.stopPropagation(); onPlay(); }} className="btn-primary" style={{ padding: '8px 16px', alignSelf: 'center', fontSize: '0.82rem', flexShrink: 0 }}>Watch</button>
    </div>
  );
};
