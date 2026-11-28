export default function Footer({ links = [], clubProfile = {} }) {
  return (
    <footer className="club-footer">
      <div className="shell flex flex-wrap items-center justify-between gap-6">
        <div>
          <a className="brand" href="#home"><span className="leaf" aria-hidden="true" />Eco Club</a>
          <p className="text-xs mt-2 max-w-sm" style={{ color: 'rgba(247, 241, 230, 0.72)' }}>
            Student-led campus conservation, documented restoration drives, and verifiable environmental impact.
          </p>
          {(clubProfile?.email || clubProfile?.location) && (
            <p className="text-xs mt-1.5" style={{ color: 'rgba(222, 185, 142, 0.9)' }}>
              {clubProfile.email && <a href={`mailto:${clubProfile.email}`}>{clubProfile.email}</a>}
              {clubProfile.email && clubProfile.location && ' · '}
              {clubProfile.location && <span>{clubProfile.location}</span>}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map(link => (
            <a
              key={`${link.label}-${link.url}`}
              href={link.url}
              target={link.url?.startsWith('http') ? '_blank' : undefined}
              rel={link.url?.startsWith('http') ? 'noopener noreferrer' : undefined}
            >
              {link.label}
            </a>
          ))}
          <a href="#events">Events</a>
          <a href="#gallery">Gallery</a>
          <a href="#achievements">Achievements</a>
          <a href="#about">About the club ↗</a>
          <a href="#admin">Admin Portal ↗</a>
        </div>
      </div>
    </footer>
  )
}
