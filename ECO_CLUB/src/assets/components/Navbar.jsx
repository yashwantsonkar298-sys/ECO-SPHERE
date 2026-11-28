import { useState } from 'react'

export default function Navbar({ names, page, currentUser, onOpenSearch }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const isHome = page === 'Home'

  return (
    <header className={isHome ? 'cover-header' : 'site-header-bar'}>
      <div className="shell nav-row">
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <a className="brand" href="#home" onClick={() => setMenuOpen(false)}>
            <span className="leaf" aria-hidden="true" />
            Eco Club
          </a>
          <div className="flex items-center gap-2 sm:hidden">
            {onOpenSearch && (
              <button
                type="button"
                className="nav-search-btn"
                aria-label="Open quick search"
                onClick={() => {
                  setMenuOpen(false)
                  onOpenSearch()
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
              </button>
            )}
            <button
              type="button"
              className="nav-mobile-toggle"
              aria-expanded={menuOpen}
              aria-controls="main-nav-links"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpen(o => !o)}
            >
              {menuOpen ? '✕' : '☰'}
            </button>
          </div>
        </div>

        <nav
          id="main-nav-links"
          aria-label="Main navigation"
          data-open={menuOpen ? 'true' : 'false'}
          className="nav-links-panel flex flex-wrap items-center gap-x-2 gap-y-2"
        >
          {names.map(name => {
            const active = page === name
            return (
              <a
                key={name}
                href={'#' + name.toLowerCase()}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={isHome ? '' : 'nav-link-pill'}
              >
                {name === 'Admin' && currentUser ? `Admin (${currentUser.role})` : name}
              </a>
            )
          })}
          {onOpenSearch && (
            <button
              type="button"
              className="nav-search-btn hidden sm:inline-flex"
              aria-label="Quick search across Eco Club (Ctrl+K)"
              onClick={onOpenSearch}
            >
              <span>Search</span>
              <span className="nav-kbd">Ctrl+K</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
