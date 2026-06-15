import React from 'react';
import { Play, Info, Star } from 'lucide-react';
import type { AnimeMedia } from '../api/anilist';

interface HeroProps {
  anime: AnimeMedia | null;
  onPlayClick: (anime: AnimeMedia) => void;
  onInfoClick: (anime: AnimeMedia) => void;
  language?: 'en' | 'jp';
}

export const Hero: React.FC<HeroProps> = ({ anime, onPlayClick, onInfoClick, language = 'en' }) => {
  if (!anime) {
    return (
      <div style={{
        height: '450px',
        width: '100%',
        backgroundColor: 'var(--bg-secondary)',
        borderRadius: 'var(--border-radius-lg)',
        margin: '20px 0',
        animation: 'pulseGlow 2s infinite ease-in-out'
      }} />
    );
  }

  const titleText = language === 'jp'
    ? (anime.title.native || anime.title.romaji)
    : (anime.title.english || anime.title.romaji);
  
  // Format description by removing HTML tags
  const descriptionText = anime.description 
    ? anime.description.replace(/<[^>]*>/g, '').substring(0, 180) + '...'
    : 'No description available.';

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      minHeight: '480px',
      borderRadius: 'var(--border-radius-lg)',
      overflow: 'hidden',
      marginTop: '20px',
      marginBottom: '30px',
      display: 'flex',
      alignItems: 'flex-end',
      boxShadow: 'var(--card-shadow)',
      border: '1px solid var(--glass-border)'
    }}>
      {/* Background Banner Image with Masking Gradients */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: anime.bannerImage ? `url(${anime.bannerImage})` : `url(${anime.coverImage.extraLarge})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center 20%',
        zIndex: 1
      }} />
      
      {/* Linear overlay to darken background for readability */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'linear-gradient(to right, rgba(10, 10, 14, 0.95) 35%, rgba(10, 10, 14, 0.6) 60%, rgba(10, 10, 14, 0.1) 100%), linear-gradient(to top, rgba(10, 10, 14, 1) 0%, rgba(10, 10, 14, 0) 50%)',
        zIndex: 2
      }} />

      {/* Content Container */}
      <div style={{
        position: 'relative',
        zIndex: 3,
        padding: '40px 5%',
        maxWidth: '600px',
        animation: 'fadeIn 0.5s ease-out forwards'
      }}>
        {/* Trending Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(249, 115, 22, 0.2)',
          border: '1px solid rgba(249, 115, 22, 0.4)',
          color: 'var(--accent-orange)',
          padding: '4px 12px',
          borderRadius: '50px',
          fontSize: '0.8rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: '16px'
        }}>
          <Star size={12} fill="var(--accent-orange)" />
          <span>Trending Today</span>
        </div>

        {/* Title */}
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 800,
          lineHeight: 1.1,
          marginBottom: '12px',
          textShadow: '0 2px 10px rgba(0,0,0,0.5)'
        }}>
          {titleText}
        </h1>

        {/* Rating and Info row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          marginBottom: '16px',
          fontSize: '0.9rem',
          color: 'var(--text-muted)'
        }}>
          {anime.averageScore && (
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              color: '#f59e0b',
              fontWeight: 600
            }}>
              <Star size={16} fill="#f59e0b" strokeWidth={0} />
              {anime.averageScore / 10}
            </span>
          )}
          <span>{anime.episodes ? `${anime.episodes} Episodes` : 'Ongoing'}</span>
          <span>{anime.status}</span>
        </div>

        {/* Description */}
        <p style={{
          color: 'var(--text-muted)',
          fontSize: '0.95rem',
          lineHeight: '1.5',
          marginBottom: '24px',
          textShadow: '0 1px 4px rgba(0,0,0,0.5)'
        }}>
          {descriptionText}
        </p>

        {/* Actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <button 
            onClick={() => onPlayClick(anime)}
            className="btn-primary"
            style={{
              padding: '12px 28px',
              fontSize: '1rem',
              borderRadius: 'var(--border-radius-md)'
            }}
          >
            <Play size={18} fill="currentColor" />
            Watch Now
          </button>
          
          <button 
            onClick={() => onInfoClick(anime)}
            className="btn-secondary"
            style={{
              padding: '12px 24px',
              fontSize: '1rem',
              borderRadius: 'var(--border-radius-md)'
            }}
          >
            <Info size={18} />
            Info
          </button>
        </div>
      </div>
    </div>
  );
};
