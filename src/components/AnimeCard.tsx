import React from 'react';
import { Star, Play } from 'lucide-react';
import type { AnimeMedia } from '../api/anilist';

interface AnimeCardProps {
  anime: AnimeMedia;
  onClick: (anime: AnimeMedia) => void;
  onPlayClick: (anime: AnimeMedia) => void;
  language?: 'en' | 'jp';
}

export const AnimeCard: React.FC<AnimeCardProps> = ({ anime, onClick, onPlayClick, language = 'en' }) => {
  const titleText = language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);
  const ratingText = anime.averageScore ? (anime.averageScore / 10).toFixed(1) : null;

  return (
    <div 
      className="glass-card"
      onClick={() => onClick(anime)}
      style={{
        position: 'relative',
        width: '180px',
        flexShrink: 0,
        borderRadius: 'var(--border-radius-md)',
        overflow: 'hidden',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Cover Image Container */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '250px',
        overflow: 'hidden'
      }}>
        <img 
          src={anime.coverImage.large} 
          alt={titleText}
          loading="lazy"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'var(--transition-smooth)'
          }}
        />

        {/* Hover Overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(10, 10, 14, 0.7)',
          opacity: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'var(--transition-smooth)',
          zIndex: 2
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.opacity = '1';
          const img = e.currentTarget.previousElementSibling as HTMLImageElement;
          if (img) img.style.transform = 'scale(1.08)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.opacity = '0';
          const img = e.currentTarget.previousElementSibling as HTMLImageElement;
          if (img) img.style.transform = 'scale(1)';
        }}
        >
          {/* Quick Play Button */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onPlayClick(anime);
            }}
            style={{
              width: '50px',
              height: '50px',
              borderRadius: '50%',
              background: 'var(--accent-gradient)',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-dark)',
              transform: 'scale(0.9)',
              transition: 'var(--transition-smooth)',
              boxShadow: 'var(--glow-shadow)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.08)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
          >
            <Play size={20} fill="currentColor" />
          </button>
        </div>

        {/* Rating Badge */}
        {ratingText && (
          <div style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            background: 'rgba(10, 10, 14, 0.85)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '3px 8px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#f59e0b',
            zIndex: 1
          }}>
            <Star size={12} fill="#f59e0b" strokeWidth={0} />
            {ratingText}
          </div>
        )}
      </div>

      {/* Info Details Footer */}
      <div style={{
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        flexGrow: 1
      }}>
        {/* Title */}
        <h4 style={{
          fontSize: '0.85rem',
          fontWeight: 600,
          lineHeight: '1.3',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          height: '2.6em'
        }}>
          {titleText}
        </h4>
        
        {/* Genres / Status Info */}
        <span style={{
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}>
          {anime.genres.slice(0, 2).join(' • ')}
        </span>
      </div>
    </div>
  );
};
