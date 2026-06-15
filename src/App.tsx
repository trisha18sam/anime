import React, { useState, useEffect, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AnimeRow } from './components/AnimeRow';
import { AnimeCard } from './components/AnimeCard';
import { DetailsModal } from './components/DetailsModal';
import { WatchPlayer } from './components/WatchPlayer';
import { BrowsePage } from './components/BrowsePage';
import { Search, Heart, History as HistoryIcon, Trash2, ArrowRight, Play, EyeOff } from 'lucide-react';
import { getHomeData } from './api/anilist';
import type { AnimeMedia, AiringSchedule } from './api/anilist';

// ─── App Contexts ──────────────────────────────────────────
interface AppContextType {
  watchlist: number[];
  toggleWatchlist: (id: number) => void;
  history: HistoryItem[];
  addToHistory: (anime: AnimeMedia, episode: number) => void;
  clearHistory: () => void;
  language: 'en' | 'jp';
  setLanguage: (lang: 'en' | 'jp') => void;
  privateMode: boolean;
  togglePrivateMode: () => void;
}

export const AppContext = createContext<AppContextType>({
  watchlist: [], toggleWatchlist: () => {}, history: [],
  addToHistory: () => {}, clearHistory: () => {},
  language: 'en', setLanguage: () => {},
  privateMode: false, togglePrivateMode: () => {}
});

export const useApp = () => useContext(AppContext);

interface HistoryItem {
  anime: AnimeMedia;
  lastWatchedEpisode: number;
  watchedAt: number;
}

// ─── Main Routing Shell ────────────────────────────────────
export default function App() {
  const [watchlist, setWatchlist] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('umaruani_watchlist') || '[]'); } catch { return []; }
  });
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try { return JSON.parse(localStorage.getItem('umaruani_history') || '[]'); } catch { return []; }
  });
  const [language, setLanguage] = useState<'en' | 'jp'>(() =>
    (localStorage.getItem('umaruani_lang') as 'en' | 'jp') || 'en'
  );
  const [privateMode, setPrivateMode] = useState(false);

  useEffect(() => {
    if (!privateMode) localStorage.setItem('umaruani_watchlist', JSON.stringify(watchlist));
  }, [watchlist, privateMode]);

  useEffect(() => {
    if (!privateMode) localStorage.setItem('umaruani_history', JSON.stringify(history));
  }, [history, privateMode]);

  useEffect(() => {
    localStorage.setItem('umaruani_lang', language);
  }, [language]);

  const toggleWatchlist = (id: number) => {
    if (privateMode) return;
    setWatchlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const addToHistory = (anime: AnimeMedia, episode: number) => {
    if (privateMode) return;
    setHistory(prev => {
      const filtered = prev.filter(item => item.anime.id !== anime.id);
      return [{ anime, lastWatchedEpisode: episode, watchedAt: Date.now() }, ...filtered].slice(0, 100);
    });
  };

  const clearHistory = () => {
    if (window.confirm('Clear all watch history?')) setHistory([]);
  };

  const togglePrivateMode = () => {
    setPrivateMode(p => !p);
  };

  const ctx: AppContextType = {
    watchlist, toggleWatchlist,
    history, addToHistory, clearHistory,
    language, setLanguage,
    privateMode, togglePrivateMode
  };

  return (
    <AppContext.Provider value={ctx}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppContext.Provider>
  );
}

// ─── Route Manager ─────────────────────────────────────────
function AppRoutes() {
  const { privateMode } = useApp();
  const location = useLocation();

  // Update document title based on route
  useEffect(() => {
    const path = location.pathname;
    let title = 'UmaruAni';
    if (path === '/' || path === '/home') title = 'UmaruAni - Home';
    else if (path.startsWith('/browse')) title = 'UmaruAni - Browse Anime';
    else if (path.startsWith('/watchlist')) title = 'UmaruAni - My Watchlist';
    else if (path.startsWith('/history')) title = 'UmaruAni - Watch History';
    else if (path.startsWith('/watch')) title = 'UmaruAni - Now Playing';
    document.title = title;
  }, [location]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {privateMode && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
          background: 'linear-gradient(90deg, #6b21a8, #4338ca)',
          padding: '4px 20px',
          display: 'flex', alignItems: 'center', gap: '8px',
          fontSize: '0.78rem', fontWeight: 600, color: '#e0e7ff',
          letterSpacing: '0.04em'
        }}>
          <EyeOff size={12} /> PRIVATE MODE — History & Watchlist are not being saved
        </div>
      )}

      <Navbar topOffset={privateMode ? 28 : 0} />

      <main style={{ flexGrow: 1, paddingTop: privateMode ? '28px' : '0' }}>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/watch/:animeId/:episode" element={<WatchPage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>

      <footer style={{
        padding: '28px 5%',
        borderTop: '1px solid var(--glass-border)',
        backgroundColor: '#07070a',
        textAlign: 'center',
        fontSize: '0.82rem',
        color: 'var(--text-muted)'
      }}>
        <p style={{ marginBottom: '6px' }}>
          <strong>UmaruAni</strong> © {new Date().getFullYear()} — Made with 🧡 for anime lovers
        </p>
        <p style={{ fontSize: '0.72rem', opacity: 0.55 }}>
          Disclaimer: Metadata from AniList API. Video embeds are third-party aggregated streams. We do not host any files.
        </p>
      </footer>
    </div>
  );
}

// ─── Home Page ─────────────────────────────────────────────
function HomePage() {
  const { history, addToHistory, language } = useApp();
  const navigate = useNavigate();
  const [homeData, setHomeData] = useState<{
    trending: AnimeMedia[];
    popular: AnimeMedia[];
    topRated: AnimeMedia[];
    airing: AiringSchedule[];
  }>({ trending: [], popular: [], topRated: [], airing: [] });
  const [homeLoading, setHomeLoading] = useState(true);
  const [selectedAnimeId, setSelectedAnimeId] = useState<number | null>(null);

  useEffect(() => {
    setHomeLoading(true);
    getHomeData()
      .then(data => {
        setHomeData({
          trending: data.trending.media,
          popular: data.popular.media,
          topRated: data.topRated.media,
          airing: data.airing.airingSchedules
        });
        setHomeLoading(false);
      })
      .catch(err => {
        console.error('Home data error:', err);
        setHomeLoading(false);
      });
  }, []);

  const handlePlayAnime = (anime: AnimeMedia) => {
    const histItem = history.find(item => item.anime.id === anime.id);
    const startEp = histItem ? histItem.lastWatchedEpisode : 1;
    navigate(`/watch/${anime.id}/${startEp}`, { state: { anime } });
  };

  const handlePlayEpisode = (anime: AnimeMedia, ep: number) => {
    setSelectedAnimeId(null);
    navigate(`/watch/${anime.id}/${ep}`, { state: { anime } });
  };

  const featuredHeroAnime = homeData.trending[0] || null;
  const getTitle = (anime: AnimeMedia) => language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);

  return (
    <div className="animate-fade-in">
      {homeLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', padding: '0 5% 60px' }}>
          <div style={{ height: '450px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-lg)', animation: 'pulseGlow 1.5s infinite ease-in-out' }} />
          <div style={{ height: '280px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', animation: 'pulseGlow 1.5s infinite ease-in-out' }} />
        </div>
      ) : (
        <>
          <Hero
            anime={featuredHeroAnime}
            onPlayClick={handlePlayAnime}
            onInfoClick={(anime) => setSelectedAnimeId(anime.id)}
            language={language}
          />

          <div style={{ padding: '0 5% 60px' }}>
            {history.length > 0 && (
              <div style={{ marginBottom: '40px' }}>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '16px', borderLeft: '4px solid var(--accent-yellow)', paddingLeft: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  ⏮ Continue Watching
                </h2>
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '10px' }} className="no-scrollbar">
                  {history.slice(0, 8).map(item => (
                    <div
                      key={item.anime.id}
                      className="glass-card"
                      style={{ width: '220px', flexShrink: 0, display: 'flex', gap: '10px', padding: '10px', cursor: 'pointer', position: 'relative', overflow: 'hidden', borderRadius: 'var(--border-radius-md)' }}
                      onClick={() => handlePlayAnime(item.anime)}
                    >
                      <img src={item.anime.coverImage.large} alt={getTitle(item.anime)} style={{ width: '60px', height: '85px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px', flexGrow: 1, overflow: 'hidden' }}>
                        <h4 style={{ fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{getTitle(item.anime)}</h4>
                        <p style={{ fontSize: '0.75rem', color: 'var(--accent-orange)', fontWeight: 600 }}>Episode {item.lastWatchedEpisode}</p>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(item.watchedAt).toLocaleDateString()}</span>
                      </div>
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,10,14,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'var(--transition-smooth)' }}
                        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                        onMouseLeave={e => e.currentTarget.style.opacity = '0'}>
                        <Play size={22} fill="var(--accent-orange)" color="var(--accent-orange)" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {homeData.airing.length > 0 && (
              <AnimeRow title="🔴 Recently Updated" animeList={homeData.airing.map(x => x.media).filter((item, i, self) => self.findIndex(t => t.id === item.id) === i)}
                onAnimeClick={a => setSelectedAnimeId(a.id)} onPlayClick={handlePlayAnime} language={language} />
            )}

            <AnimeRow title="🔥 Trending Now" animeList={homeData.trending}
              onAnimeClick={a => setSelectedAnimeId(a.id)} onPlayClick={handlePlayAnime} language={language} />
            <AnimeRow title="⭐ Most Popular" animeList={homeData.popular}
              onAnimeClick={a => setSelectedAnimeId(a.id)} onPlayClick={handlePlayAnime} language={language} />
            <AnimeRow title="🏆 All-Time Best" animeList={homeData.topRated}
              onAnimeClick={a => setSelectedAnimeId(a.id)} onPlayClick={handlePlayAnime} language={language} />
          </div>
        </>
      )}

      {selectedAnimeId !== null && (
        <DetailsModal
          animeId={selectedAnimeId}
          onClose={() => setSelectedAnimeId(null)}
          onPlayEpisode={handlePlayEpisode}
          onLoadAnimeId={id => setSelectedAnimeId(id)}
          language={language}
        />
      )}
    </div>
  );
}

// ─── Watch Page (Route: /watch/:animeId/:episode) ──────────
function WatchPage() {
  const { animeId, episode } = useParams<{ animeId: string; episode: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { addToHistory } = useApp();

  const [anime, setAnime] = useState<AnimeMedia | null>(location.state?.anime || null);
  const [loading, setLoading] = useState(!location.state?.anime);
  const { language } = useApp();

  const animeIdNum = parseInt(animeId || '0');
  const episodeNum = parseInt(episode || '1');

  useEffect(() => {
    if (!anime) {
      setLoading(true);
      import('./api/anilist').then(({ getAnimeDetail }) => {
        getAnimeDetail(animeIdNum).then(data => {
          setAnime(data.Media);
          setLoading(false);
        }).catch(() => {
          setLoading(false);
          navigate('/home');
        });
      });
    }
  }, [animeIdNum]);

  useEffect(() => {
    if (anime) addToHistory(anime, episodeNum);
  }, [anime, episodeNum]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '16px' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-orange)', borderRadius: '50%', animation: 'pulseGlow 1s infinite linear' }} />
      <p style={{ color: 'var(--text-muted)' }}>Loading player...</p>
    </div>
  );

  if (!anime) return null;

  const totalEpisodes = anime.episodes || (anime.status === 'RELEASING' && anime.nextAiringEpisode ? anime.nextAiringEpisode.episode - 1 : 12);

  return (
    <WatchPlayer
      anime={anime}
      episode={episodeNum}
      totalEpisodes={totalEpisodes}
      onClose={() => navigate(-1)}
      onEpisodeChange={(ep) => navigate(`/watch/${animeIdNum}/${ep}`, { state: { anime }, replace: true })}
      language={language}
    />
  );
}

// ─── Watchlist Page (Route: /watchlist) ───────────────────
function WatchlistPage() {
  const { watchlist, toggleWatchlist, language } = useApp();
  const navigate = useNavigate();
  const [watchlistMedia, setWatchlistMedia] = useState<AnimeMedia[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedAnimeId, setSelectedAnimeId] = useState<number | null>(null);

  useEffect(() => {
    if (watchlist.length === 0) { setWatchlistMedia([]); return; }
    setLoading(true);
    const q = `query ($ids: [Int]) { Page(page:1,perPage:50) { media(id_in:$ids,type:ANIME) { id idMal title{romaji english native} coverImage{extraLarge large color} genres averageScore episodes status format } } }`;
    fetch('https://graphql.anilist.co', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, variables: { ids: watchlist } })
    }).then(r => r.json()).then(d => {
      if (d.data?.Page?.media) setWatchlistMedia(d.data.Page.media);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [watchlist]);

  const handlePlayEpisode = (anime: AnimeMedia, ep: number) => {
    setSelectedAnimeId(null);
    navigate(`/watch/${anime.id}/${ep}`, { state: { anime } });
  };

  return (
    <div className="animate-fade-in" style={{ padding: '30px 5% 60px' }}>
      <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Heart size={24} fill="var(--accent-orange)" color="var(--accent-orange)" /> My Watchlist
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 400 }}>({watchlist.length} anime)</span>
      </h2>

      {loading ? (
        <div style={gridStyle}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ width: '180px', height: '330px', backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)', animation: 'pulseGlow 1.5s infinite ease-in-out' }} />
          ))}
        </div>
      ) : watchlistMedia.length > 0 ? (
        <div style={gridStyle}>
          {watchlistMedia.map(anime => (
            <AnimeCard key={anime.id} anime={anime} language={language}
              onClick={a => setSelectedAnimeId(a.id)}
              onPlayClick={a => navigate(`/watch/${a.id}/1`, { state: { anime: a } })}
            />
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
          <Heart size={48} strokeWidth={1} style={{ marginBottom: '15px', color: 'rgba(255,255,255,0.1)' }} />
          <p style={{ fontSize: '1.1rem', marginBottom: '10px' }}>Your watchlist is empty.</p>
          <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>Browse anime and add to watchlist!</p>
          <button className="btn-primary" onClick={() => navigate('/browse')}>Browse Anime <ArrowRight size={16} /></button>
        </div>
      )}

      {selectedAnimeId !== null && (
        <DetailsModal animeId={selectedAnimeId} onClose={() => setSelectedAnimeId(null)}
          onPlayEpisode={handlePlayEpisode} onLoadAnimeId={id => setSelectedAnimeId(id)} language={language} />
      )}
    </div>
  );
}

// ─── History Page (Route: /history) ───────────────────────
function HistoryPage() {
  const { history, clearHistory, language } = useApp();
  const navigate = useNavigate();
  const [selectedAnimeId, setSelectedAnimeId] = useState<number | null>(null);

  const getTitle = (anime: AnimeMedia) => language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);

  const handlePlayEpisode = (anime: AnimeMedia, ep: number) => {
    setSelectedAnimeId(null);
    navigate(`/watch/${anime.id}/${ep}`, { state: { anime } });
  };

  return (
    <div className="animate-fade-in" style={{ padding: '30px 5% 60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '25px' }}>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <HistoryIcon size={24} color="var(--accent-orange)" /> Watch History
        </h2>
        {history.length > 0 && (
          <button onClick={clearHistory} className="btn-secondary" style={{ borderColor: '#ef4444', color: '#ef4444', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(239,68,68,0.08)'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}>
            <Trash2 size={16} /> Clear All
          </button>
        )}
      </div>

      {history.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {history.map(item => (
            <div key={item.anime.id} className="glass-card animate-fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px', borderRadius: 'var(--border-radius-md)', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer' }} onClick={() => setSelectedAnimeId(item.anime.id)}>
                <img src={item.anime.coverImage.large} alt={getTitle(item.anime)} style={{ width: '55px', height: '78px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--glass-border)' }} />
                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '5px' }}>{getTitle(item.anime)}</h3>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <span style={{ color: 'var(--accent-orange)', fontWeight: 600 }}>Ep {item.lastWatchedEpisode}</span>
                    <span>•</span>
                    <span>{new Date(item.watchedAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => navigate(`/watch/${item.anime.id}/${item.lastWatchedEpisode}`, { state: { anime: item.anime } })}
                  className="btn-primary" style={{ padding: '8px 18px', fontSize: '0.88rem' }}>
                  <Play size={14} fill="currentColor" /> Resume
                </button>
                <button onClick={() => setSelectedAnimeId(item.anime.id)} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '0.88rem' }}>Details</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
          <HistoryIcon size={48} strokeWidth={1} style={{ marginBottom: '15px', color: 'rgba(255,255,255,0.1)' }} />
          <p style={{ fontSize: '1.1rem', marginBottom: '10px' }}>No watch history yet.</p>
          <p style={{ fontSize: '0.9rem', marginBottom: '20px' }}>Start watching anime to see your history here!</p>
          <button className="btn-primary" onClick={() => navigate('/home')}>Start Watching <ArrowRight size={16} /></button>
        </div>
      )}

      {selectedAnimeId !== null && (
        <DetailsModal animeId={selectedAnimeId} onClose={() => setSelectedAnimeId(null)}
          onPlayEpisode={handlePlayEpisode} onLoadAnimeId={id => setSelectedAnimeId(id)} language={language} />
      )}
    </div>
  );
}

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
  gap: '20px',
  marginTop: '20px'
};
