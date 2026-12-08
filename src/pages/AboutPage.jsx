import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ABOUT_STORY,
  CORE_VALUES,
  IMAGES,
  INSTRUCTORS_AND_STAFF,
  LEADERSHIP_TEAM,
  PROFESSIONAL_ORGS,
} from '../data/shipmateData';
import { ChevronDownIcon, ExternalIcon, SectorIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { apiUrl } from '../utils/api';
import { groupClientsBySector, loadLocalClientsFallback, loadLocalIndustriesFallback } from '../utils/clientsData';

function TeamMemberCard({
  name,
  badge,
  badgeClass = 'eyebrow eyebrow-navy',
  role,
  credentials,
  photo,
  paragraphs,
  links = [],
  largeAvatar = false,
  isOpen,
  onToggle,
}) {
  return (
    <article className={`team-card${isOpen ? ' is-open' : ''}`}>
      <button
        type="button"
        className="team-card-trigger"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <div className={`team-avatar${largeAvatar ? ' avatar-lg' : ''}`}>
          <img src={photo} alt={name} loading="lazy" />
        </div>

        <div className="team-meta">
          {badge && (
            <span className={badgeClass} style={{ marginBottom: 6, padding: '3px 10px', fontSize: '0.7rem' }}>
              {badge}
            </span>
          )}
          <h3>{name}</h3>
          <div className="team-role">{role}</div>
          {credentials && <div className="team-sub mono">{credentials}</div>}
        </div>

        <span className="team-chevron" aria-hidden="true">
          <ChevronDownIcon />
        </span>
      </button>

      {isOpen && (
        <div className="team-bio-panel">
          <div className="team-bio-inner">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
            {links.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                {links.map((lnk) => (
                  <a
                    key={lnk.url}
                    className="btn btn-outline btn-sm"
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {lnk.label} <ExternalIcon />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export default function AboutPage() {
  useDocumentTitle('About Us — Mission, Values & Story');
  const [selectedSector, setSelectedSector] = useState('all');
  const [openCards, setOpenCards] = useState({});
  const [clientGroups, setClientGroups] = useState(() =>
    groupClientsBySector(loadLocalClientsFallback(), loadLocalIndustriesFallback())
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl('/api/clients'));
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (data.ok && Array.isArray(data.groups)) {
          setClientGroups(data.groups);
        } else if (data.ok && Array.isArray(data.clients)) {
          setClientGroups(groupClientsBySector(data.clients, data.industries || []));
        }
      } catch {
        // Keep seeded/local fallback when API is unreachable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleCard = (key) => {
    setOpenCards((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allStaffOpen = INSTRUCTORS_AND_STAFF.every((m) => !!openCards[`staff-${m.name}`]);
  const toggleAllStaff = () => {
    setOpenCards((prev) => {
      const next = { ...prev };
      INSTRUCTORS_AND_STAFF.forEach((m) => {
        next[`staff-${m.name}`] = !allStaffOpen;
      });
      return next;
    });
  };

  const activeSector =
    selectedSector === 'all' || clientGroups.some((g) => g.id === selectedSector)
      ? selectedSector
      : 'all';

  const visibleClientGroups =
    activeSector === 'all'
      ? clientGroups
      : clientGroups.filter((g) => g.id === activeSector);

  return (
    <>
      {/* Page Hero */}
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgAboutHeadquarters}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <span>About Us</span>
          </div>
          <span className="eyebrow eyebrow-dark">Established 1991 &bull; Over 5,000 Clients Worldwide</span>
          <h1>Our Mission, Values &amp; Story</h1>
          <p className="lead">
            Founded on U.S. Coast Guard chemical engineering expertise and more than three decades of real-world
            regulatory leadership across every mode of transport.
          </p>
        </div>
      </section>

      {/* Our Story, Mission & Vision */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid" style={{ alignItems: 'start' }}>
            <div>
              <span className="eyebrow">Our Story</span>
              <h2>From U.S. Coast Guard HQ to Global Hazmat Leadership</h2>
              {ABOUT_STORY.map((para, idx) => (
                <p key={idx} style={{ lineHeight: 1.75 }}>
                  {para}
                </p>
              ))}
              <p style={{ marginTop: 14, fontWeight: 700, color: 'var(--text-heading)' }}>
                &ndash; Steven Charles Hunt, CEO &amp; Founder of ShipMate, Inc.
              </p>
            </div>
            <div className="split-media">
              <div className="media-frame" style={{ marginBottom: 24 }}>
                <img src={IMAGES.aboutMission} alt="ShipMate mission and global dangerous goods logistics" loading="lazy" />
              </div>

              <div className="card" style={{ borderTop: '4px solid var(--green-600)', marginBottom: 20 }}>
                <span className="eyebrow" style={{ alignSelf: 'flex-start' }}>Our Mission</span>
                <p style={{ fontSize: '0.95rem' }}>
                  To ensure that our clients are fully compliant with all applicable regulatory requirements and
                  industry best management practices by delivering the highest quality training and consulting, by
                  providing outstanding customer service and support, and by offering innovative, cost-effective
                  products and solutions.
                </p>
                <p className="text-green" style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                  We are fully committed to ensuring safety, preserving life, promoting health and protecting the
                  environment.
                </p>
              </div>

              <div className="card" style={{ borderTop: '4px solid var(--navy-700)' }}>
                <span className="eyebrow eyebrow-navy" style={{ alignSelf: 'flex-start' }}>Our Vision</span>
                <p style={{ fontSize: '0.95rem' }}>
                  To be recognized by our clients and our peers as the leader for dangerous goods, health and safety,
                  and environmental management training and consulting.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Our Core Values */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow">Our Core Values</span>
            <h2>The Guiding Principles Behind Our Culture</h2>
            <p className="lead">
              Our core values represent the set of essential guiding principles for our company. These core values
              define the basis of our culture and who we are as people.
            </p>
          </Reveal>

          <Reveal className="grid-4">
            {CORE_VALUES.map((val) => (
              <div key={val.name} className="card">
                <div className="icon-box green"><strong>{val.code}</strong></div>
                <h4>{val.name}</h4>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>{val.desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Executive Leadership (Circle Avatars + Dropdown Bio Toggle) */}
      <section className="section" id="leadership">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Executive Leadership</span>
            <h2>Founder &amp; Vice President</h2>
            <p className="lead">
              Click any leadership card to read their full regulatory background and experience.
            </p>
          </Reveal>

          <Reveal className="team-grid">
            {LEADERSHIP_TEAM.map((leader) => {
              const key = `leader-${leader.name}`;
              return (
                <TeamMemberCard
                  key={key}
                  name={leader.name}
                  badge={leader.role}
                  badgeClass={leader.badgeClass}
                  role={leader.role}
                  credentials={leader.credentials}
                  photo={leader.photo}
                  paragraphs={leader.paragraphs}
                  largeAvatar
                  isOpen={!!openCards[key]}
                  onToggle={() => toggleCard(key)}
                />
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* Instructors & Administrative Staff (Circle Avatars + Dropdown Bio Toggle) */}
      <section className="section section-alt" id="team">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow">Meet the Team</span>
            <h2>Instructors &amp; Administrative Staff</h2>
            <p className="lead">
              Click any team member below to expand their full bio, specialties, and background.
            </p>
            <div style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={toggleAllStaff}>
                {allStaffOpen ? 'Collapse All Bios' : 'Expand All Bios'}
              </button>
            </div>
          </Reveal>

          <Reveal className="team-grid">
            {INSTRUCTORS_AND_STAFF.map((member) => {
              const key = `staff-${member.name}`;
              return (
                <TeamMemberCard
                  key={key}
                  name={member.name}
                  badge={member.since}
                  badgeClass="eyebrow eyebrow-navy"
                  role={member.role}
                  photo={member.photo}
                  paragraphs={member.paragraphs}
                  links={member.links}
                  isOpen={!!openCards[key]}
                  onToggle={() => toggleCard(key)}
                />
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* Professional Organizations */}
      <section className="section">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow">Industry Affiliations</span>
            <h2>Professional Organizations</h2>
            <p className="lead">
              ShipMate&trade; is an active member of leading dangerous goods, industrial hygiene, and chemical hazard
              communication organizations worldwide.
            </p>
          </Reveal>

          <Reveal className="media-frame padded" style={{ maxWidth: 920, margin: '0 auto 28px' }}>
            <img
              src={IMAGES.organizationsBanner}
              alt="Professional organizations including IHMM, AIHA, COSTHA, DGTA, and SCHS"
              loading="lazy"
            />
          </Reveal>

          <Reveal className="tag-cloud" style={{ justifyContent: 'center' }}>
            {PROFESSIONAL_ORGS.map((org) => (
              <a
                key={org.name}
                className="tag-chip"
                href={org.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {org.name} <ExternalIcon />
              </a>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Sample Client List (All 14 Industries & 140+ Real Clients) */}
      <section className="section section-alt" id="clients">
        <div className="container">
          <Reveal className="section-header">
            <span className="eyebrow eyebrow-navy">5,000+ Clients Worldwide Since 1991</span>
            <h2>Sample Client List Across {clientGroups.length} Industries</h2>
            <p className="lead">
              Since 1991, ShipMate&trade; has worked with and provided training and consulting solutions for more than
              5,000 clients worldwide &mdash; from independent trucking firms to multi-national manufacturing
              corporations.
            </p>
          </Reveal>

          <div className="filter-bar">
            <button
              type="button"
              className={`filter-btn${activeSector === 'all' ? ' active' : ''}`}
              onClick={() => setSelectedSector('all')}
            >
              <SectorIcon id="all" size={15} />
              All Industries ({clientGroups.length})
            </button>
            {clientGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={`filter-btn${activeSector === group.id ? ' active' : ''}`}
                onClick={() => setSelectedSector(group.id)}
              >
                <SectorIcon id={group.id} size={15} />
                {group.sector} ({group.clients.length})
              </button>
            ))}
          </div>

          <div className="grid-2">
            {visibleClientGroups.map((group) => (
              <div key={group.id} className="card">
                <div className="sector-card-head">
                  <div className="sector-card-title">
                    <span className="sector-icon-badge">
                      <SectorIcon id={group.id} size={20} />
                    </span>
                    <h3 style={{ margin: 0, fontSize: '1.16rem' }}>{group.sector}</h3>
                  </div>
                  <span className="search-badge">
                    {group.clients.length} {group.clients.length === 1 ? 'client' : 'clients'}
                  </span>
                </div>
                <div className="tag-cloud" style={{ gap: 8 }}>
                  {group.clients.map((client) => {
                    const clientName = Array.isArray(client) ? client[0] : client.name;
                    const clientUrl = Array.isArray(client) ? client[1] : client.website_url;
                    const clientKey = Array.isArray(client) ? clientName : client.id || clientName;
                    return clientUrl ? (
                      <a
                        key={clientKey}
                        className="tag-chip"
                        style={{ fontSize: '0.82rem', padding: '6px 11px' }}
                        href={clientUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {clientName}
                      </a>
                    ) : (
                      <span
                        key={clientKey}
                        className="tag-chip"
                        style={{ fontSize: '0.82rem', padding: '6px 11px' }}
                      >
                        {clientName}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
