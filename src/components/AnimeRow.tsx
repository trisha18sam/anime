import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimeCard } from './AnimeCard';
import type { AnimeMedia } from '../api/anilist';

interface AnimeRowProps {
  title: string;
  animeList: AnimeMedia[];
  onAnimeClick: (anime: AnimeMedia) => void;
  onPlayClick: (anime: AnimeMedia) => void;
  language?: 'en' | 'jp';
}

export const AnimeRow: React.FC<AnimeRowProps> = ({ title, animeList, onAnimeClick, onPlayClick, language = 'en' }) => {
  const rowRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollTo = direction === 'left' 
        ? scrollLeft - clientWidth * 0.75 
        : scrollLeft + clientWidth * 0.75;
      
      rowRef.current.scrollTo({
        left: scrollTo,
        behavior: 'smooth'
      });
    }
  };

  if (animeList.length === 0) return null;

  return (
    <div style={{
      marginBottom: '35px',
      position: 'relative'
    }}>
      {/* Title */}
      <h2 style={{
        fontSize: '1.4rem',
        fontWeight: 700,
        marginBottom: '16px',
        paddingLeft: '1%',
        borderLeft: '4px solid var(--accent-orange)'
      }}>
        {title}
      </h2>

      {/* Row Container with Navigation Arrows */}
      <div 
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center'
        }}
        onMouseEnter={(e) => {
          const arrows = e.currentTarget.querySelectorAll('.nav-arrow');
          arrows.forEach(a => (a as HTMLElement).style.opacity = '1');
        }}
        onMouseLeave={(e) => {
          const arrows = e.currentTarget.querySelectorAll('.nav-arrow');
          arrows.forEach(a => (a as HTMLElement).style.opacity = '0');
        }}
      >
        {/* Left Arrow Button */}
        <button
          className="nav-arrow"
          onClick={() => scroll('left')}
          style={{
            position: 'absolute',
            left: '-15px',
            zIndex: 10,
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'rgba(10, 10, 14, 0.9)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            opacity: 0,
            transition: 'var(--transition-smooth)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        >
          <ChevronLeft size={24} />
        </button>

        {/* Scrollable List */}
        <div
          ref={rowRef}
          className="no-scrollbar"
          style={{
            display: 'flex',
            gap: '20px',
            overflowX: 'auto',
            padding: '5px 5px 15px 5px',
            width: '100%',
            scrollBehavior: 'smooth'
          }}
        >
          {animeList.map((anime) => (
            <AnimeCard
              key={anime.id}
              anime={anime}
              onClick={onAnimeClick}
              onPlayClick={onPlayClick}
              language={language}
            />
          ))}
        </div>

        {/* Right Arrow Button */}
        <button
          className="nav-arrow"
          onClick={() => scroll('right')}
          style={{
            position: 'absolute',
            right: '-15px',
            zIndex: 10,
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'rgba(10, 10, 14, 0.9)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            opacity: 0,
            transition: 'var(--transition-smooth)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        >
          <ChevronRight size={24} />
        </button>
      </div>
    </div>
  );
};
