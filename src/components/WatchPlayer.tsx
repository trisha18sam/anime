import React, { useState, useEffect, useCallback } from 'react';
import { 
  ChevronLeft, ChevronRight, X, HelpCircle, Star, Maximize2, Minimize2,
  Lightbulb, MessageSquare, Send, Shield, ShieldOff, 
  ArrowLeft, RotateCcw, AlertTriangle
} from 'lucide-react';
import type { AnimeMedia } from '../api/anilist';
import { useNavigate } from 'react-router-dom';

interface WatchPlayerProps {
  anime: AnimeMedia;
  episode: number;
  totalEpisodes: number;
  onClose: () => void;
  onEpisodeChange: (episode: number) => void;
  language?: 'en' | 'jp';
}

interface MockComment {
  id: number;
  username: string;
  avatar: string;
  text: string;
  time: string;
  likes: number;
}

// These are the confirmed-working embed providers for anime
const SERVERS = [
  { id: 'vidsrc',   name: 'Server 1 (vidsrc)' },
  { id: 'embedsu',  name: 'Server 2 (embed.su)' },
  { id: 'vidlink',  name: 'Server 3 (vidlink)' },
  { id: 'vidsrcxyz', name: 'Server 4 (vidsrc.xyz)' },
];

export const WatchPlayer: React.FC<WatchPlayerProps> = ({
  anime, episode, totalEpisodes, onClose, onEpisodeChange, language = 'en'
}) => {
  const navigate = useNavigate();
  const [server, setServer] = useState<string>(() =>
    localStorage.getItem('umaruani_server') || 'vidsrc'
  );
  const [subOrDub, setSubOrDub] = useState<'sub' | 'dub'>('sub');
  const [isExpanded, setIsExpanded] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  // Default OFF — most embeds refuse to load with any sandbox restrictions
  const [sandboxMode, setSandboxMode] = useState<'relaxed' | 'off'>(() =>
    (localStorage.getItem('umaruani_sandbox') as any) || 'off'
  );
  const [iframeKey, setIframeKey] = useState(0);
  const [streamError, setStreamError] = useState(false);

  // TMDB Mapping
  const [tmdbId, setTmdbId] = useState<number | null>(null);
  const [mappingSeason, setMappingSeason] = useState(1);
  const [mappingLoading, setMappingLoading] = useState(true);

  // Comments
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState<MockComment[]>([
    { id: 1, username: 'Umaru_Cola', avatar: '🧡', text: 'UmaruAni is so clean! Finally ad-free!', time: '2m ago', likes: 14 },
    { id: 2, username: 'GojoSatoru', avatar: '🕶️', text: 'Amazing episode! The animation is top tier.', time: '5m ago', likes: 42 },
    { id: 3, username: 'SukuNa', avatar: '😈', text: 'This arc hits different. Absolutely peak fiction.', time: '12m ago', likes: 27 },
    { id: 4, username: 'NarutoFan99', avatar: '🍜', text: 'Just discovered this site. Never going back to ads!', time: '20m ago', likes: 19 },
  ]);

  useEffect(() => { localStorage.setItem('umaruani_sandbox', sandboxMode); }, [sandboxMode]);
  useEffect(() => { localStorage.setItem('umaruani_server', server); }, [server]);

  // Load TMDB mapping from CDN
  useEffect(() => {
    let active = true;
    setMappingLoading(true);
    setTmdbId(null);
    setStreamError(false);

    fetch('https://cdn.jsdelivr.net/gh/Fribb/anime-lists@master/anime-list-full.json')
      .then(res => res.json())
      .then((data: any[]) => {
        if (!active) return;
        const item = data.find(x => x.anilist_id === anime.id || (x.mal_id && x.mal_id === anime.idMal));
        if (item && item.themoviedb_id) {
          const id = item.themoviedb_id.tv || item.themoviedb_id.movie || null;
          setTmdbId(id);
          setMappingSeason(item.season?.tmdb || 1);
        }
        setMappingLoading(false);
      })
      .catch(() => {
        if (active) setMappingLoading(false);
      });

    return () => { active = false; };
  }, [anime.id, anime.idMal]);

  const getPlayerUrl = useCallback(() => {
    const isMovie = anime.format === 'MOVIE' || anime.episodes === 1;
    const malId = anime.idMal || anime.id;
    const anilistId = anime.id;

    // When TMDB ID is available, use TV/Movie routes (more streams, better quality)
    if (tmdbId) {
      switch (server) {
        case 'vidsrc':
          return isMovie
            ? `https://vidsrc.to/embed/movie/${tmdbId}`
            : `https://vidsrc.to/embed/tv/${tmdbId}/${mappingSeason}/${episode}`;
        case 'embedsu':
          return isMovie
            ? `https://embed.su/embed/movie/${tmdbId}`
            : `https://embed.su/embed/tv/${tmdbId}/${mappingSeason}/${episode}`;
        case 'vidlink':
          return isMovie
            ? `https://vidlink.pro/movie/${tmdbId}?primaryColor=f97316&autoplay=true`
            : `https://vidlink.pro/tv/${tmdbId}/${mappingSeason}/${episode}?primaryColor=f97316&autoplay=true`;
        case 'vidsrcxyz':
          return isMovie
            ? `https://vidsrc.xyz/embed/movie?tmdb=${tmdbId}`
            : `https://vidsrc.xyz/embed/tv?tmdb=${tmdbId}&season=${mappingSeason}&episode=${episode}`;
      }
    }

    // Anime-direct fallback routes (using MAL ID — most providers use this)
    switch (server) {
      case 'vidsrc':
        // vidsrc.to supports: /embed/anime/{mal_id}/{episode}
        return `https://vidsrc.to/embed/anime/${malId}/${episode}`;
      case 'embedsu':
        // embed.su supports: /embed/anime/{mal_id}/{episode}
        return `https://embed.su/embed/anime/${malId}/${episode}`;
      case 'vidlink':
        // vidlink.pro supports: /anime/{anilist_id}/{episode}/{sub|dub}
        return `https://vidlink.pro/anime/${anilistId}/${episode}/${subOrDub}?primaryColor=f97316&autoplay=true`;
      case 'vidsrcxyz':
        // vidsrc.xyz format (alternative)
        return `https://vidsrc.xyz/embed/anime?mal=${malId}&episode=${episode}`;
      default:
        return `https://vidsrc.to/embed/anime/${malId}/${episode}`;
    }
  }, [server, tmdbId, mappingSeason, episode, subOrDub, anime]);

  const getSandbox = (): string | undefined => {
    // 'off' = no sandbox attribute at all → embed loads freely (recommended)
    if (sandboxMode === 'off') return undefined;
    // 'relaxed' = minimal permissions (some embeds still refuse this)
    return 'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-presentation allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation';
  };

  const reload = () => { setIframeKey(k => k + 1); setStreamError(false); };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setComments(prev => [{ id: Date.now(), username: 'You', avatar: '🐹', text: commentText, time: 'Just now', likes: 0 }, ...prev]);
    setCommentText('');
  };

  const title = language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);

  const descriptionText = (anime as any).description?.replace(/<[^>]*>/g, '') || 'No synopsis available.';

  return (
    <div style={{
      minHeight: '100vh', backgroundColor: lightsOff ? '#020203' : '#050507',
      color: 'var(--text-main)', transition: 'background-color 0.4s ease',
    }}>
      {/* ── Header ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 3%', borderBottom: '1px solid rgba(255,255,255,0.05)',
        backgroundColor: '#0a0a0e', opacity: lightsOff ? 0.3 : 1,
        transition: 'opacity 0.3s ease', gap: '12px', flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.85rem', padding: '6px 10px', borderRadius: '6px', transition: 'var(--transition-smooth)' }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-main)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}>
            <ArrowLeft size={16} /> Back
          </button>
          <div>
            <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--accent-orange)', fontWeight: 600, letterSpacing: '0.05em' }}>
              Episode {episode} of {totalEpisodes || '?'}
            </span>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>{title}</h2>
          </div>
        </div>
        <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', borderRadius: '50%', width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-main)' }}>
          <X size={16} />
        </button>
      </div>

      {/* ── Main Layout ── */}
      <div style={{
        display: 'flex', flexDirection: 'row', flexWrap: 'wrap', width: '100%',
        maxWidth: isExpanded ? '100%' : '1440px', margin: '0 auto',
        padding: isExpanded ? '10px 0' : '20px 3%', gap: '24px'
      }}>
        {/* ── Left: Player + Controls + Info ── */}
        <div style={{ flexGrow: 1, flexBasis: '700px', display: 'flex', flexDirection: 'column' }}>
          
          {/* Player Iframe */}
          <div className="video-container" style={{
            width: '100%', position: 'relative',
            borderRadius: isExpanded ? '0' : 'var(--border-radius-lg)',
            border: isExpanded ? 'none' : '1px solid var(--glass-border)',
            overflow: 'hidden',
          }}>
            {mappingLoading ? (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0a0a0e', gap: '12px' }}>
                <div style={{ width: '36px', height: '36px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: 'var(--accent-orange)', borderRadius: '50%', animation: 'pulseGlow 1s infinite linear' }} />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Resolving stream source...</span>
              </div>
            ) : streamError ? (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0a0a0e', gap: '16px', padding: '20px', textAlign: 'center' }}>
                <AlertTriangle size={36} color="#f59e0b" />
                <div>
                  <p style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '6px' }}>Stream Could Not Be Loaded</p>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Try a different server or turn off ad protection.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button onClick={reload} className="btn-primary" style={{ padding: '8px 18px' }}><RotateCcw size={14} /> Retry</button>
                  <button onClick={() => setSandboxMode('off')} className="btn-secondary" style={{ padding: '8px 18px' }}>Turn Off AdBlock</button>
                </div>
              </div>
            ) : (
              <iframe
                key={`${iframeKey}-${server}-${episode}-${subOrDub}`}
                src={getPlayerUrl()}
                title={`${title} - Episode ${episode}`}
                allowFullScreen
                scrolling="no"
                sandbox={getSandbox()}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                style={{ width: '100%', height: '100%', border: 'none', position: 'absolute', top: 0, left: 0 }}
              />
            )}
          </div>

          {/* Controls Bar */}
          <div style={{
            display: 'flex', flexWrap: 'wrap', alignItems: 'center',
            justifyContent: 'space-between', gap: '10px',
            padding: '12px 16px', backgroundColor: '#0a0a0e',
            border: '1px solid var(--glass-border)', borderTop: 'none',
            borderBottomLeftRadius: isExpanded ? '0' : 'var(--border-radius-md)',
            borderBottomRightRadius: isExpanded ? '0' : 'var(--border-radius-md)',
            opacity: lightsOff ? 0.3 : 1, transition: 'opacity 0.3s ease',
          }}>
            {/* Episode Nav */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button onClick={() => onEpisodeChange(episode - 1)} disabled={episode <= 1}
                className="btn-secondary" style={{ opacity: episode <= 1 ? 0.3 : 1, padding: '6px 12px', fontSize: '0.82rem' }}>
                <ChevronLeft size={13} /> Prev
              </button>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                Ep {episode} / {totalEpisodes || '?'}
              </span>
              <button onClick={() => onEpisodeChange(episode + 1)}
                disabled={totalEpisodes > 0 && episode >= totalEpisodes}
                className="btn-secondary" style={{ opacity: (totalEpisodes > 0 && episode >= totalEpisodes) ? 0.3 : 1, padding: '6px 12px', fontSize: '0.82rem' }}>
                Next <ChevronRight size={13} />
              </button>
            </div>

            {/* Server + Sub/Dub */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', background: 'var(--bg-tertiary)', borderRadius: '6px', padding: '2px', border: '1px solid var(--glass-border)', flexWrap: 'wrap', gap: '2px' }}>
                {SERVERS.map(s => (
                  <button key={s.id} onClick={() => { setServer(s.id); reload(); }}
                    style={{ background: server === s.id ? 'var(--accent-gradient)' : 'none', color: server === s.id ? '#fff' : 'var(--text-muted)', border: 'none', padding: '4px 10px', borderRadius: '4px', fontSize: '0.73rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-smooth)', whiteSpace: 'nowrap' }}>
                    {s.name}
                  </button>
                ))}
              </div>

              {server === 'vidlink' && (
                <div style={{ display: 'flex', background: 'var(--bg-tertiary)', borderRadius: '6px', padding: '2px', border: '1px solid var(--glass-border)' }}>
                  {(['sub', 'dub'] as const).map(sd => (
                    <button key={sd} onClick={() => { setSubOrDub(sd); reload(); }}
                      style={{ background: subOrDub === sd ? 'var(--accent-orange)' : 'none', color: subOrDub === sd ? '#fff' : 'var(--text-muted)', border: 'none', padding: '4px 10px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', transition: 'var(--transition-smooth)', textTransform: 'uppercase' }}>
                      {sd}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {/* Sandbox Toggle: OFF (recommended) or Relaxed */}
              <button
                onClick={() => { setSandboxMode(prev => prev === 'off' ? 'relaxed' : 'off'); reload(); }}
                title={sandboxMode === 'off' ? 'Ad protection: OFF (embeds load freely). Click to restrict.' : 'Ad protection: RELAXED. Click to disable for better compatibility.'}
                style={{
                  background: 'none', border: '1px solid var(--glass-border)',
                  backgroundColor: sandboxMode === 'off' ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)',
                  color: sandboxMode === 'off' ? '#ef4444' : '#f59e0b',
                  display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 9px',
                  borderRadius: '6px', fontSize: '0.73rem', fontWeight: 600, cursor: 'pointer'
                }}>
                {sandboxMode === 'off' ? <ShieldOff size={11} /> : <Shield size={11} />}
                {sandboxMode === 'off' ? 'Unrestricted' : 'Restricted'}
              </button>

              <button onClick={reload} title="Reload player" style={{ background: 'none', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', cursor: 'pointer' }}>
                <RotateCcw size={12} />
              </button>

              <button onClick={() => setLightsOff(!lightsOff)} title="Toggle lights" style={{ background: 'none', border: '1px solid var(--glass-border)', backgroundColor: lightsOff ? 'rgba(245,158,11,0.2)' : 'var(--bg-tertiary)', color: lightsOff ? '#f59e0b' : 'var(--text-muted)', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', cursor: 'pointer' }}>
                <Lightbulb size={12} />
              </button>

              <button onClick={() => setIsExpanded(!isExpanded)} title="Expand" style={{ background: 'none', border: '1px solid var(--glass-border)', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)', width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', cursor: 'pointer' }}>
                {isExpanded ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
              </button>
            </div>
          </div>

          {/* Info Banner */}
          <div style={{
            marginTop: '10px', padding: '10px 14px', display: 'flex', gap: '10px', alignItems: 'flex-start',
            backgroundColor: sandboxMode === 'off' ? 'rgba(34,197,94,0.05)' : 'rgba(245,158,11,0.05)',
            border: `1px solid ${sandboxMode === 'off' ? 'rgba(34,197,94,0.15)' : 'rgba(245,158,11,0.15)'}`,
            borderRadius: 'var(--border-radius-sm)', fontSize: '0.78rem', color: 'var(--text-muted)',
            opacity: lightsOff ? 0.2 : 1, transition: 'opacity 0.3s ease', flexWrap: 'wrap'
          }}>
            <HelpCircle size={13} color={sandboxMode === 'off' ? '#22c55e' : '#f59e0b'} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span style={{ flexGrow: 1 }}>
              {sandboxMode === 'off'
                ? `✅ Unrestricted mode — embeds load fully. ${tmdbId ? `Using TMDB ID ${tmdbId} (Season ${mappingSeason}).` : 'Using direct anime route by MAL ID.'}`
                : `⚠️ Restricted mode active. If you see a blank screen or "Enable JavaScript" message, click "Unrestricted" button above.`
              }
            </span>
          </div>

          {/* Anime Info */}
          <div style={{ marginTop: '22px', padding: '18px', backgroundColor: 'rgba(25,25,36,0.4)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--glass-border)', opacity: lightsOff ? 0.15 : 1, transition: 'opacity 0.3s ease' }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, flexGrow: 1 }}>About the Anime</h3>
              {anime.averageScore && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#f59e0b', fontSize: '0.82rem', fontWeight: 600, backgroundColor: 'rgba(245,158,11,0.1)', padding: '2px 8px', borderRadius: '6px' }}>
                  <Star size={11} fill="#f59e0b" strokeWidth={0} /> {(anime.averageScore / 10).toFixed(1)}
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: '1.55', maxHeight: '110px', overflowY: 'auto', marginBottom: '14px', paddingRight: '8px' }}>
              {descriptionText}
            </p>
            <div style={{ display: 'flex', gap: '18px', fontSize: '0.82rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px', flexWrap: 'wrap' }}>
              <div><strong>Format:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.format || 'TV'}</span></div>
              <div><strong>Status:</strong> <span style={{ color: anime.status === 'RELEASING' ? '#22c55e' : 'var(--text-main)' }}>{anime.status}</span></div>
              {(anime as any).studios?.edges[0] && <div><strong>Studio:</strong> <span style={{ color: 'var(--text-main)' }}>{(anime as any).studios.edges[0].node.name}</span></div>}
              {anime.seasonYear && <div><strong>Year:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.seasonYear}</span></div>}
              {anime.genres && <div><strong>Genres:</strong> <span style={{ color: 'var(--accent-orange)' }}>{anime.genres.slice(0, 3).join(', ')}</span></div>}
            </div>
          </div>

          {/* Comments */}
          <div style={{ marginTop: '22px', padding: '18px', backgroundColor: 'rgba(25,25,36,0.4)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--glass-border)', opacity: lightsOff ? 0.15 : 1, transition: 'opacity 0.3s ease', marginBottom: '40px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={15} color="var(--accent-orange)" /> Comments ({comments.length})
            </h3>
            <form onSubmit={handleSendComment} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input type="text" placeholder="Join the discussion..." value={commentText}
                onChange={e => setCommentText(e.target.value)}
                style={{ flexGrow: 1, backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--glass-border)', borderRadius: '8px', padding: '10px 14px', color: 'var(--text-main)', outline: 'none', fontSize: '0.85rem', fontFamily: 'inherit' }} />
              <button type="submit" className="btn-primary" style={{ padding: '0 16px', borderRadius: '8px' }}>
                <Send size={13} />
              </button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
              {comments.map(c => (
                <div key={c.id} style={{ display: 'flex', gap: '10px', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '10px' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', flexShrink: 0 }}>{c.avatar}</div>
                  <div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '3px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{c.username}</span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{c.time}</span>
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: '1.4', margin: 0 }}>{c.text}</p>
                    <button onClick={() => setComments(prev => prev.map(x => x.id === c.id ? { ...x, likes: x.likes + 1 } : x))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.72rem', cursor: 'pointer', marginTop: '4px' }}>
                      👍 {c.likes}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right: Episodes + Recommendations ── */}
        <div style={{ width: '300px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '20px', opacity: lightsOff ? 0.1 : 1, transition: 'opacity 0.3s ease' }}>
          {/* Episode List */}
          <div style={{ backgroundColor: 'rgba(25,25,36,0.4)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--glass-border)', padding: '18px', maxHeight: '500px', display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px', flexShrink: 0 }}>
              Episodes ({totalEpisodes})
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px', overflowY: 'auto' }} className="no-scrollbar">
              {Array.from({ length: totalEpisodes }).map((_, i) => {
                const ep = i + 1;
                const isCurrent = ep === episode;
                return (
                  <button key={ep} onClick={() => onEpisodeChange(ep)} style={{
                    padding: '8px 0', borderRadius: '5px', border: `1px solid ${isCurrent ? 'var(--accent-orange)' : 'var(--glass-border)'}`,
                    backgroundColor: isCurrent ? 'var(--accent-orange)' : 'var(--bg-tertiary)',
                    color: isCurrent ? '#0a0a0e' : 'var(--text-main)', fontSize: '0.8rem', fontWeight: 600,
                    cursor: 'pointer', transition: 'var(--transition-smooth)', fontFamily: 'inherit',
                  }}
                    onMouseEnter={e => { if (!isCurrent) { e.currentTarget.style.backgroundColor = 'rgba(249,115,22,0.2)'; e.currentTarget.style.color = 'var(--accent-orange)'; } }}
                    onMouseLeave={e => { if (!isCurrent) { e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; e.currentTarget.style.color = 'var(--text-main)'; } }}>
                    {ep}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recommendations */}
          {(anime as any).recommendations?.edges?.length > 0 && (
            <div style={{ backgroundColor: 'rgba(25,25,36,0.4)', borderRadius: 'var(--border-radius-lg)', border: '1px solid var(--glass-border)', padding: '18px' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '14px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '10px' }}>
                You Might Also Like
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(anime as any).recommendations.edges
                  .filter((e: any) => e.node?.mediaRecommendation)
                  .slice(0, 4)
                  .map((edge: any, idx: number) => {
                    const rec = edge.node.mediaRecommendation;
                    const recTitle = language === 'jp' ? (rec.title.native || rec.title.romaji) : (rec.title.english || rec.title.romaji);
                    return (
                      <div key={idx} style={{ display: 'flex', gap: '10px', cursor: 'pointer' }} onClick={() => navigate(`/watch/${rec.id}/1`, { state: { anime: rec } })}>
                        <img src={rec.coverImage.large} alt={recTitle} style={{ width: '46px', height: '66px', objectFit: 'cover', borderRadius: '5px', flexShrink: 0 }} />
                        <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '3px' }}>
                          <h4 style={{ fontSize: '0.78rem', fontWeight: 600, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{recTitle}</h4>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{rec.type} • {rec.status}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
