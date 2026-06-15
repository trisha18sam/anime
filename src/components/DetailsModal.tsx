import React, { useState, useEffect } from 'react';
import { X, Play, Heart, Star, Film, Sparkles, BookOpen } from 'lucide-react';
import { getAnimeDetail } from '../api/anilist';
import type { AnimeMedia } from '../api/anilist';
import { useApp } from '../App';

interface DetailsModalProps {
  animeId: number;
  onClose: () => void;
  onPlayEpisode: (anime: AnimeMedia, episode: number, total: number) => void;
  onLoadAnimeId: (id: number) => void;
  language?: 'en' | 'jp';
}

export const DetailsModal: React.FC<DetailsModalProps> = ({
  animeId,
  onClose,
  onPlayEpisode,
  onLoadAnimeId,
  language = 'en'
}) => {
  const { watchlist, toggleWatchlist } = useApp();
  const [anime, setAnime] = useState<AnimeMedia | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getAnimeDetail(animeId)
      .then((data) => {
        if (active) {
          setAnime(data.Media);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Failed to load details');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [animeId]);

  if (loading) {
    return (
      <div style={modalBackdropStyle}>
        <div className="glass-panel" style={modalLoadingStyle}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(255,255,255,0.1)',
            borderTopColor: 'var(--accent-orange)',
            borderRadius: '50%',
            animation: 'pulseGlow 1.5s infinite linear',
            margin: '0 auto 15px auto'
          }} />
          <p style={{ color: 'var(--text-muted)' }}>Loading Details...</p>
        </div>
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div style={modalBackdropStyle}>
        <div className="glass-panel" style={modalLoadingStyle}>
          <p style={{ color: '#ef4444', marginBottom: '15px' }}>{error || 'Anime not found'}</p>
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  const isFavorited = watchlist.includes(anime.id);
  const titleText = language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);
  
  // Calculate watchable episodes
  let airedCount = 0;
  if (anime.status === 'FINISHED') {
    airedCount = anime.episodes || 0;
  } else if (anime.status === 'RELEASING') {
    if (anime.nextAiringEpisode) {
      airedCount = anime.nextAiringEpisode.episode - 1;
    } else {
      airedCount = anime.episodes || 12;
    }
  } else if (anime.status === 'NOT_YET_RELEASED') {
    airedCount = 0;
  } else {
    airedCount = anime.episodes || 0;
  }

  // Generate episodes array
  const episodes = Array.from({ length: airedCount }, (_, i) => i + 1);

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div 
        className="glass-panel animate-fade-in" 
        style={modalContentStyle}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner section */}
        <div style={{
          position: 'relative',
          height: '240px',
          width: '100%',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: anime.bannerImage ? `url(${anime.bannerImage})` : `url(${anime.coverImage.extraLarge})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center 30%',
            zIndex: 1
          }} />
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(to top, var(--bg-primary) 0%, rgba(10, 10, 14, 0.4) 60%, rgba(10, 10, 14, 0.1) 100%)',
            zIndex: 2
          }} />
          
          {/* Close button */}
          <button 
            onClick={onClose}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              zIndex: 10,
              background: 'rgba(10, 10, 14, 0.8)',
              border: '1px solid var(--glass-border)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-main)',
              transition: 'var(--transition-smooth)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(10, 10, 14, 0.8)'}
          >
            <X size={20} />
          </button>
        </div>

        {/* Info Content Section */}
        <div style={{ padding: '0 4% 40px 4%', marginTop: '-80px', position: 'relative', zIndex: 3 }}>
          <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
            {/* Left Column: Cover & Simple stats */}
            <div style={{ width: '220px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <img 
                src={anime.coverImage.extraLarge} 
                alt={titleText}
                style={{
                  width: '100%',
                  borderRadius: 'var(--border-radius-md)',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.8)',
                  border: '2px solid var(--glass-border)'
                }}
              />
              
              {/* Watchlist Toggle Button */}
              <button 
                onClick={() => toggleWatchlist(anime.id)}
                className="btn-secondary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  borderColor: isFavorited ? 'var(--accent-orange)' : 'var(--glass-border)',
                  backgroundColor: isFavorited ? 'rgba(249, 115, 22, 0.1)' : 'var(--bg-tertiary)'
                }}
              >
                <Heart size={16} fill={isFavorited ? 'var(--accent-orange)' : 'none'} color={isFavorited ? 'var(--accent-orange)' : 'var(--text-main)'} />
                {isFavorited ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              {/* Side Info Fields */}
              <div style={{
                backgroundColor: 'rgba(25, 25, 36, 0.4)',
                padding: '15px',
                borderRadius: 'var(--border-radius-md)',
                fontSize: '0.85rem',
                border: '1px solid var(--glass-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                color: 'var(--text-muted)'
              }}>
                <div><strong>Format:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.format || 'N/A'}</span></div>
                <div><strong>Episodes:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.episodes || 'Ongoing'}</span></div>
                <div><strong>Duration:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.duration ? `${anime.duration} mins` : 'N/A'}</span></div>
                <div><strong>Status:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.status}</span></div>
                {anime.studios && anime.studios.edges.length > 0 && (
                  <div><strong>Studio:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.studios.edges[0].node.name}</span></div>
                )}
                {anime.season && (
                  <div><strong>Season:</strong> <span style={{ color: 'var(--text-main)' }}>{anime.season} {anime.seasonYear}</span></div>
                )}
              </div>
            </div>

            {/* Right Column: Title, Synopsis, Trailer, Episodes, Relations */}
            <div style={{ flexGrow: 1, flexBasis: '400px', display: 'flex', flexDirection: 'column', gap: '25px' }}>
              <div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: '1.2', marginBottom: '8px' }}>{titleText}</h1>
                <p style={{ fontSize: '0.95rem', color: 'var(--accent-yellow)', fontWeight: 500 }}>{anime.title.romaji}</p>
                {anime.title.native && <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{anime.title.native}</p>}

                {/* Score & Genres */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
                  {anime.averageScore && (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.3)',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '0.9rem',
                      fontWeight: 600,
                      color: '#f59e0b'
                    }}>
                      <Star size={16} fill="#f59e0b" strokeWidth={0} />
                      {anime.averageScore / 10} Score
                    </div>
                  )}

                  {anime.genres.map((genre) => (
                    <span 
                      key={genre} 
                      style={{
                        backgroundColor: 'var(--bg-tertiary)',
                        border: '1px solid var(--glass-border)',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: 500,
                        color: 'var(--text-main)'
                      }}
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              </div>

              {/* Synopsis / Description */}
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <BookOpen size={16} color="var(--accent-orange)" /> Synopsis
                </h3>
                <p 
                  style={{
                    color: 'var(--text-muted)',
                    fontSize: '0.95rem',
                    lineHeight: '1.6',
                    maxHeight: '180px',
                    overflowY: 'auto',
                    paddingRight: '10px'
                  }}
                  dangerouslySetInnerHTML={{ __html: anime.description || 'No synopsis available.' }}
                />
              </div>

              {/* Episode List */}
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Play size={16} color="var(--accent-orange)" /> Episode List ({airedCount} available)
                </h3>
                {airedCount > 0 ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))',
                    gap: '10px',
                    maxHeight: '220px',
                    overflowY: 'auto',
                    paddingRight: '5px'
                  }}>
                    {episodes.map((ep) => (
                      <button
                        key={ep}
                        onClick={() => onPlayEpisode(anime, ep, airedCount)}
                        style={{
                          backgroundColor: 'var(--bg-tertiary)',
                          color: 'var(--text-main)',
                          border: '1px solid var(--glass-border)',
                          padding: '10px 0',
                          borderRadius: '8px',
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'var(--transition-smooth)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--accent-orange)';
                          e.currentTarget.style.color = 'var(--text-dark)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          e.currentTarget.style.color = 'var(--text-main)';
                        }}
                      >
                        {ep}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {anime.status === 'NOT_YET_RELEASED' ? 'This anime has not aired yet.' : 'No watchable episodes found.'}
                  </p>
                )}
              </div>

              {/* YouTube Trailer */}
              {anime.trailer && anime.trailer.site === 'youtube' && (
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Film size={16} color="var(--accent-orange)" /> Official Trailer
                  </h3>
                  <div className="video-container">
                    <iframe 
                      src={`https://www.youtube.com/embed/${anime.trailer.id}`} 
                      title={`${titleText} Trailer`}
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* Relations (Sequels / Prequels) */}
              {anime.relations && anime.relations.edges.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Sparkles size={16} color="var(--accent-orange)" /> Related Media
                  </h3>
                  <div style={{
                    display: 'flex',
                    gap: '15px',
                    overflowX: 'auto',
                    paddingBottom: '10px'
                  }} className="no-scrollbar">
                    {anime.relations.edges
                      .filter(edge => edge.node.type === 'ANIME')
                      .map((edge, idx) => {
                        const relTitle = edge.node.title.english || edge.node.title.romaji;
                        return (
                          <div 
                            key={idx}
                            onClick={() => onLoadAnimeId(edge.node.id)}
                            style={{
                              width: '120px',
                              flexShrink: 0,
                              cursor: 'pointer'
                            }}
                          >
                            <img 
                              src={edge.node.coverImage.large} 
                              alt={relTitle}
                              style={{
                                width: '100%',
                                height: '160px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid var(--glass-border)',
                                marginBottom: '6px'
                              }}
                            />
                            <p style={{
                              fontSize: '0.75rem',
                              color: 'var(--accent-orange)',
                              fontWeight: 600,
                              textTransform: 'capitalize',
                              marginBottom: '2px'
                            }}>
                              {edge.relationType.replace(/_/g, ' ')}
                            </p>
                            <p style={{
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              lineHeight: '1.3'
                            }}>
                              {relTitle}
                            </p>
                          </div>
                        );
                    })}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {anime.recommendations && anime.recommendations.edges.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Star size={16} color="var(--accent-orange)" /> Recommended Anime
                  </h3>
                  <div style={{
                    display: 'flex',
                    gap: '15px',
                    overflowX: 'auto',
                    paddingBottom: '10px'
                  }} className="no-scrollbar">
                    {anime.recommendations.edges
                      .filter(edge => edge.node && edge.node.mediaRecommendation && edge.node.mediaRecommendation.type === 'ANIME')
                      .map((edge, idx) => {
                        const rec = edge.node.mediaRecommendation!;
                        const recTitle = rec.title.english || rec.title.romaji;
                        return (
                          <div 
                            key={idx}
                            onClick={() => onLoadAnimeId(rec.id)}
                            style={{
                              width: '120px',
                              flexShrink: 0,
                              cursor: 'pointer'
                            }}
                          >
                            <img 
                              src={rec.coverImage.large} 
                              alt={recTitle}
                              style={{
                                width: '100%',
                                height: '160px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid var(--glass-border)',
                                marginBottom: '6px'
                              }}
                            />
                            <p style={{
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              lineHeight: '1.3'
                            }}>
                              {recTitle}
                            </p>
                          </div>
                        );
                    })}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Styling Object definitions
const modalBackdropStyle: React.CSSProperties = {
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100vh',
  backgroundColor: 'rgba(5, 5, 7, 0.85)',
  backdropFilter: 'blur(8px)',
  zIndex: 500,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 20px',
  overflowY: 'auto'
};

const modalLoadingStyle: React.CSSProperties = {
  padding: '30px 50px',
  borderRadius: 'var(--border-radius-md)',
  textAlign: 'center',
  maxWidth: '400px',
  width: '100%'
};

const modalContentStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '960px',
  borderRadius: 'var(--border-radius-lg)',
  overflow: 'hidden',
  position: 'relative',
  margin: 'auto',
  boxShadow: 'var(--card-shadow)',
  border: '1px solid var(--glass-border)',
  backgroundColor: 'var(--bg-secondary)'
};
