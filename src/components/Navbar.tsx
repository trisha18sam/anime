import React, { useState, useRef } from 'react';
import { Home, Compass, Heart, History, Sparkles, Search, Shuffle, EyeOff, Eye, X } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../App';

interface NavbarProps {
  topOffset?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ topOffset = 0 }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, privateMode, togglePrivateMode } = useApp();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const activeTab = location.pathname.split('/')[1] || 'home';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/browse?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const openSearch = () => {
    setSearchOpen(true);
    setTimeout(() => searchRef.current?.focus(), 100);
  };

  const randomAnimeIds = [113415, 20, 21, 16498, 97986, 101922, 101348, 22319, 11061, 31964, 38524, 1535];
  const handleRandom = () => {
    const id = randomAnimeIds[Math.floor(Math.random() * randomAnimeIds.length)];
    navigate(`/watch/${id}/1`);
  };

  const navItems = [
    { id: 'home', label: 'Home', icon: Home, path: '/home' },
    { id: 'browse', label: 'Browse', icon: Compass, path: '/browse' },
    { id: 'watchlist', label: 'Watchlist', icon: Heart, path: '/watchlist' },
    { id: 'history', label: 'History', icon: History, path: '/history' },
  ];

  return (
    <nav className="glass-panel" style={{
      position: 'sticky',
      top: topOffset,
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 4%',
      borderBottom: '1px solid var(--glass-border)',
      height: '64px',
      gap: '16px',
    }}>
      {/* Logo */}
      <div onClick={() => navigate('/home')} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none', flexShrink: 0 }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-gradient)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--glow-shadow)' }}>
          <Sparkles size={17} color="#0a0a0e" strokeWidth={2.5} />
        </div>
        <span style={{ fontSize: '1.4rem', fontWeight: 700, letterSpacing: '-0.03em', fontFamily: "'Space Grotesk', sans-serif" }}>
          Umaru<span style={{ color: 'var(--accent-orange)' }}>Ani</span>
        </span>
      </div>

      {/* Search Bar (center) */}
      <form onSubmit={handleSearch} style={{ flexGrow: 1, maxWidth: '420px', position: 'relative' }}>
        <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <input
          ref={searchRef}
          type="text"
          id="main-search-input"
          placeholder="Search anime..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Escape') { setSearchQuery(''); } }}
          style={{
            width: '100%',
            padding: '9px 36px 9px 34px',
            borderRadius: '50px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--glass-border)',
            color: 'var(--text-main)',
            fontSize: '0.88rem',
            fontFamily: 'inherit',
            outline: 'none',
            transition: 'var(--transition-smooth)',
          }}
          onFocus={e => e.target.style.borderColor = 'var(--accent-orange)'}
          onBlur={e => e.target.style.borderColor = 'var(--glass-border)'}
        />
        {searchQuery && (
          <button type="button" onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        )}
      </form>

      {/* Nav Items */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => navigate(item.path)}
            style={{
              background: 'none',
              border: 'none',
              color: activeTab === item.id ? 'var(--accent-orange)' : 'var(--text-muted)',
              fontSize: '0.88rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: 'var(--border-radius-sm)',
              transition: 'var(--transition-smooth)',
              backgroundColor: activeTab === item.id ? 'rgba(249, 115, 22, 0.1)' : 'transparent',
              whiteSpace: 'nowrap'
            }}
            onMouseEnter={e => { if (activeTab !== item.id) e.currentTarget.style.color = 'var(--text-main)'; }}
            onMouseLeave={e => { if (activeTab !== item.id) e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            <item.icon size={16} />
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {/* Random */}
        <button
          onClick={handleRandom}
          title="Random Anime"
          style={{
            background: 'none', border: '1px solid var(--glass-border)',
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-muted)',
            padding: '6px 10px', borderRadius: 'var(--border-radius-sm)',
            cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: '5px',
            transition: 'var(--transition-smooth)'
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent-yellow)'; e.currentTarget.style.borderColor = 'var(--accent-yellow)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
        >
          <Shuffle size={14} />
          <span className="nav-label">Random</span>
        </button>

        {/* Language Toggle */}
        <div style={{ display: 'flex', background: 'var(--bg-tertiary)', borderRadius: '6px', padding: '2px', border: '1px solid var(--glass-border)' }}>
          {(['en', 'jp'] as const).map(lang => (
            <button
              key={lang}
              onClick={() => setLanguage(lang)}
              style={{
                background: language === lang ? 'var(--accent-gradient)' : 'none',
                color: language === lang ? '#0a0a0e' : 'var(--text-muted)',
                border: 'none', padding: '4px 10px', borderRadius: '4px',
                fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                transition: 'var(--transition-smooth)', letterSpacing: '0.05em'
              }}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Private Mode Toggle */}
        <button
          onClick={togglePrivateMode}
          title={privateMode ? 'Disable Private Mode' : 'Enable Private Mode'}
          style={{
            background: privateMode ? 'rgba(107, 33, 168, 0.25)' : 'var(--bg-tertiary)',
            border: `1px solid ${privateMode ? '#a855f7' : 'var(--glass-border)'}`,
            color: privateMode ? '#a855f7' : 'var(--text-muted)',
            padding: '6px 10px', borderRadius: 'var(--border-radius-sm)',
            cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600,
            display: 'flex', alignItems: 'center', gap: '5px',
            transition: 'var(--transition-smooth)'
          }}
        >
          {privateMode ? <EyeOff size={14} /> : <Eye size={14} />}
          <span className="nav-label">{privateMode ? 'Private' : 'Normal'}</span>
        </button>
      </div>
    </nav>
  );
};
