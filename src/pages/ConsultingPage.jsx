import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon, CheckIcon, ExternalIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

const INDUSTRIES_SERVED = [
  'Aerospace',
  'Automotive',
  'Cosmetics',
  'Chemical',
  'Communication',
  'Computer',
  'Consumer Products',
  'Electronics',
  'Government',
  'Manufacturing',
  'Military',
  'Pharmaceutical',
  'Retail',
  'Technology',
  'Third-Party Logistics',
  'Transportation',
  'Utilities',
];

const CORE_SERVICES = [
  {
    num: '01',
    title: 'Dangerous Goods Transportation',
    desc: 'Our dangerous goods experts have helped thousands of companies comply with the domestic and international requirements for the transportation of dangerous goods by all modes.',
  },
  {
    num: '02',
    title: 'Chemical Management',
    desc: 'We are able to quickly and effectively evaluate our clients’ internal operations and identify areas of improvement in chemical management including inventory control, classification of chemicals and substances, storage and handling, product labeling, transportation and disposal.',
  },
  {
    num: '03',
    title: 'Safety Programs',
    desc: 'Our goal is to help companies create and maintain safer work environments for all employees. Our professional services go above and beyond simply helping companies prevent costly accidents. We will help your company develop a safer, more productive work environment. Our programs will help your company promote employee awareness of safety issues and implement best practices, thereby improving quality, productivity, and profitability.',
  },
];

const PRODUCT_LABELING_STANDARDS = [
  { label: 'U.S. OSHA’s Hazard Communication Standard', href: 'https://www.osha.gov/hazcom' },
  { label: 'Globally Harmonized System for Classification & Labeling of Chemicals', href: 'https://unece.org/about-ghs' },
  { label: 'Health Canada’s Workplace Hazardous Materials Information System' },
  { label: 'Consumer Product Safety Commission' },
  { label: 'Canadian Consumer Packaging Labelling Act & Regulations' },
  { label: 'European Directive 67/548/EEC' },
  { label: 'European CLP Regulation 1272/2008' },
  { label: 'U.S. FDA’s Federal Food, Drug and Cosmetic Act and Fair Packaging and Labeling Act' },
  { label: 'European Cosmetics Directive 76/768/EEC' },
  { label: 'European Biocidal Products Directive 98/8/EC' },
];

const EMS_BENEFITS = [
  'Improve its environmental performance',
  'Ensure compliance',
  'Prevent pollution and conserve resources',
  'Reduce and mitigate risks',
  'Attract new customers',
  'Increase production and efficiencies',
  'Reduce costs',
  'Enhance employee morale',
  'Enhance its corporate image with public, regulators, lenders & investors',
  'Qualify for recognition/incentive programs',
  'Improve employee awareness of environmental issues and responsibilities',
];

const COMPLIANCE_REVIEW_AREAS = [
  'Overview, Roles & Responsibilities',
  'Compliance Procedures',
  'Hazardous Materials Part Number Identification & Review',
  'Hazardous Materials Parts Receiving',
  'Hazardous Materials Parts Storage & Warehousing',
  'Hazardous Materials Parts Return & Warranty',
  'Training',
  'Compliance Reviews & Inspections',
  'Accountability',
  'Standard Work Practices',
  'Marking, Labeling and Placarding',
  'Hazardous Materials Documentation',
  'Review of Safety Data Sheets & Product Sheets',
  'Training Materials & Recordkeeping',
  'Hazardous Waste Transportation Documentation',
  'Spill Response Procedures',
  'Hazardous Materials Security',
  'Other Relevant Information',
];

export default function ConsultingPage() {
  useDocumentTitle('Dangerous Goods & EHS Consulting');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgConsultingStrategy}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb">
            <Link to="/">Home</Link> <span>/</span> <Link to="/services">Services</Link> <span>/</span>{' '}
            <span>Consulting</span>
          </div>
          <span className="eyebrow eyebrow-dark">More Than 4,000 Clients Worldwide Since 1991</span>
          <h1>Dangerous Goods &amp; EHS Consulting</h1>
          <p className="lead">
            Guided by Our Vision and Mission — following the principles of Kaizen, Genba Kanri, Genchi Genbutsu,
            Responsible Care&reg;, and Responsible Distribution Process&trade;.
          </p>
        </div>
      </section>

      {/* Section 1: Overview & Industries Served (Official ShipMate Copy) */}
      <section className="section">
        <div className="container">
          <Reveal className="split-grid">
            <div>
              <span className="eyebrow">Overview</span>
              <h2>Trusted Compliance Consulting Since 1991</h2>
              <p className="lead">
                ShipMate&trade; is proud of the fact that the majority of our work comes from satisfied clients who
                reengage our services or recommend us to others. Since 1991, we have provided training and consulting
                on dangerous goods transportation, environmental management, and workplace health and safety, to more
                than 4,000 clients worldwide.
              </p>
              <p className="text-muted" style={{ marginTop: 14, lineHeight: 1.75 }}>
                We are guided by Our Vision and Mission, following the principles of <strong>Kaizen</strong>,{' '}
                <strong>Genba Kanri</strong>, <strong>Genchi Genbutsu</strong>, as well as industry initiatives such
                as <strong>Responsible Care&reg;</strong> and <strong>Responsible Distribution Process&trade;</strong>.
                We strive to add value to the consulting experience and our clients will attest to the fact that our
                professional fees are often minor compared to the ongoing savings we&rsquo;ve helped them achieve.
              </p>
              <div className="btn-group" style={{ marginTop: 24 }}>
                <Link className="btn btn-primary" to="/contact">
                  Schedule Compliance Consultation <ArrowIcon />
                </Link>
                <Link className="btn btn-outline" to="/legal">
                  Explore Legal Services
                </Link>
              </div>
            </div>

            <div className="split-media">
              <div className="card" style={{ padding: 28 }}>
                <span className="eyebrow eyebrow-navy" style={{ marginBottom: 10 }}>Cross-Industry Experience</span>
                <h3 style={{ marginBottom: 10 }}>Industries Served by ShipMate&rsquo;s Professionals</h3>
                <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.65, marginBottom: 18 }}>
                  ShipMate&rsquo;s professionals are experienced in a wide variety of industries including:
                </p>
                <div className="tag-cloud" style={{ gap: 8 }}>
                  {INDUSTRIES_SERVED.map((ind) => (
                    <span key={ind} className="tag-chip" style={{ fontSize: '0.82rem', padding: '6px 12px' }}>
                      {ind}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 2: Consulting Services (All 6 Real Practice Areas from ShipMate.com) */}
      <section className="section section-alt">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Consulting Services</span>
            <h2>Six Core Compliance Consulting Areas</h2>
            <p className="lead">
              Practical consulting across dangerous goods transportation, chemical management, product labeling,
              environmental management systems, workplace safety programs, and facility compliance reviews.
            </p>
          </Reveal>

          {/* Row 1: Dangerous Goods Transportation, Chemical Management, Safety Programs */}
          <Reveal className="grid-3">
            {CORE_SERVICES.map((svc) => (
              <div key={svc.num} className="card">
                <div className="icon-box green">
                  <strong>{svc.num}</strong>
                </div>
                <h3>{svc.title}</h3>
                <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7 }}>
                  {svc.desc}
                </p>
              </div>
            ))}
          </Reveal>

          {/* Row 2: Product Labeling & Environmental Management Systems (EMS) */}
          <Reveal className="grid-2" style={{ marginTop: 24 }}>
            <div className="card" style={{ padding: 30, display: 'flex', flexDirection: 'column' }}>
              <div className="icon-box green">
                <strong>04</strong>
              </div>
              <h3 style={{ marginBottom: 10 }}>Product Labeling</h3>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 16 }}>
                ShipMate&trade; works with clients to develop product labels that comply with national and
                international chemical labeling requirements including, but not limited to:
              </p>
              <ul className="check-list" style={{ marginBottom: 18 }}>
                {PRODUCT_LABELING_STANDARDS.map((item) => (
                  <li key={item.label} style={{ fontSize: '0.88rem' }}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>
                      {item.href ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: 'var(--text-accent-green)',
                            fontWeight: 600,
                            textDecoration: 'underline',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {item.label} <ExternalIcon size={12} />
                        </a>
                      ) : (
                        item.label
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 'auto', marginBottom: 0 }}>
                ShipMate&trade; has also translated customers&rsquo; product labels into many languages.{' '}
                <Link to="/contact" style={{ color: 'var(--text-accent-green)', fontWeight: 600 }}>
                  Call or contact us for a quote today!
                </Link>
              </p>
            </div>

            <div className="card" style={{ padding: 30, display: 'flex', flexDirection: 'column' }}>
              <div className="icon-box green">
                <strong>05</strong>
              </div>
              <h3 style={{ marginBottom: 10 }}>Environmental Management Systems</h3>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.7, marginBottom: 16 }}>
                An Environmental Management System (EMS) can have both economic and environmental benefits. For
                example, an EMS may help your company:
              </p>
              <ul className="check-list" style={{ marginBottom: 18 }}>
                {EMS_BENEFITS.map((benefit) => (
                  <li key={benefit} style={{ fontSize: '0.88rem' }}>
                    <span className="check-icon"><CheckIcon /></span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted" style={{ fontSize: '0.88rem', marginTop: 'auto', marginBottom: 0 }}>
                ShipMate&trade; can help your company develop programs, processes and practices that will enable your
                company to reduce its environmental impact and increase its operating efficiency.
              </p>
            </div>
          </Reveal>

          {/* Row 3: Compliance Reviews (All 18 Official Inspection Areas) */}
          <Reveal style={{ marginTop: 24 }}>
            <div className="card" style={{ padding: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div className="icon-box green" style={{ marginBottom: 0 }}>
                  <strong>06</strong>
                </div>
                <div>
                  <span className="eyebrow" style={{ marginBottom: 4 }}>Detailed Facility Inspections</span>
                  <h3 style={{ marginBottom: 0 }}>Compliance Reviews</h3>
                </div>
              </div>
              <p className="text-muted" style={{ fontSize: '0.95rem', lineHeight: 1.7, marginBottom: 22, maxWidth: 920 }}>
                Hazardous Materials Compliance Review &amp; Inspection projects will include a detailed review of
                shipping, receiving, handling, storage &amp; warehousing. The various commodities shipped to and from
                the facility will be inspected and will include a summary for the following areas:
              </p>
              <div className="grid-3" style={{ gap: '10px 24px' }}>
                {COMPLIANCE_REVIEW_AREAS.map((area) => (
                  <div
                    key={area}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      fontSize: '0.89rem',
                      lineHeight: 1.5,
                    }}
                  >
                    <span className="check-icon" style={{ marginTop: 2 }}><CheckIcon /></span>
                    <span>{area}</span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 3: Our Consultants (Official ShipMate Bios & Photos) */}
      <section className="section">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Leadership &amp; Technical Experts</span>
            <h2>Our Consultants</h2>
            <p className="lead">
              Work directly with seasoned dangerous goods, environmental, and health &amp; safety specialists.
            </p>
          </Reveal>

          <Reveal className="grid-2">
            <div className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <img
                  src={IMAGES.huntHeadshot}
                  alt="Steven C. Hunt, DGSA, CHMM, CDGP, CET, CDGT"
                  loading="lazy"
                  style={{
                    width: 88,
                    height: 112,
                    objectFit: 'cover',
                    borderRadius: 12,
                    flexShrink: 0,
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <div>
                  <h3 style={{ marginBottom: 4 }}>
                    <Link to="/about" style={{ color: 'inherit' }}>
                      Steven C. Hunt
                    </Link>
                  </h3>
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-accent-green)', fontWeight: 600 }}>
                    DGSA, CHMM, CDGP, CET, CDGT
                  </span>
                </div>
              </div>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.75, margin: 0 }}>
                Mr. Hunt is a highly skilled, motivated and dedicated professional, specializing in Chemicals and
                Hazardous Materials Transportation, Environmental and Waste Management, and Health and Safety for
                General Industry. Mr. Hunt has extensive experience in transportation and training program development,
                leadership and management, and engineering. Steve Hunt has provided consultation to large and small
                businesses, carriers, shippers, freight forwarders and non-vessel operating common carriers, agents,
                brokers, institutions and associations, chemical manufacturers and distributors, Federal, state and
                local agencies including the U.S. Department of Transportation, Department of Commerce, U.S. Customs
                &amp; Border Patrol, California Highway Patrol, and U.S. Coast Guard.
              </p>
            </div>

            <div className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <img
                  src={IMAGES.consultingField}
                  alt="Pamela C. Postuma — ShipMate Senior Consultant"
                  loading="lazy"
                  style={{
                    width: 112,
                    height: 112,
                    objectFit: 'cover',
                    borderRadius: 12,
                    flexShrink: 0,
                    border: '1px solid var(--border-subtle)',
                  }}
                />
                <div>
                  <h3 style={{ marginBottom: 4 }}>Pamela C. Postuma</h3>
                  <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-accent-green)', fontWeight: 600 }}>
                    Dangerous Goods, WERCS &amp; GHS Specialist (Since 2003)
                  </span>
                </div>
              </div>
              <p className="text-muted" style={{ fontSize: '0.92rem', lineHeight: 1.75, margin: 0 }}>
                Ms. Postuma is a highly skilled, dedicated and motivated professional, specializing in the transport of
                dangerous goods for the automotive, chemical and cosmetics industries. Ms. Postuma has extensive
                experience as the international shipping manager and logistics coordinator for a major cosmetics
                manufacturer, prior to joining ShipMate, Inc. in 2003. Pam has provided training and conducted
                compliance reviews for hundreds of customers. She is also quite skilled in the use of the WERCS system
                which is used by very large retailers. Pam has authored hundreds of Safety Data Sheets and is
                thoroughly familiar with the Globally Harmonized System of Classification and Labeling of Chemicals
                (GHS). She has also delivered scores of presentations to various trade groups and industry associations.
              </p>
            </div>
          </Reveal>

          <Reveal className="cta-band" style={{ marginTop: 48 }}>
            <div>
              <h2>Ready to Schedule a Compliance Review or Consultation?</h2>
              <p>
                Speak directly with ShipMate&rsquo;s consulting team at +1 (310) 370-3600 or request a proposal online.
              </p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">
                Talk to a Consultant <ArrowIcon />
              </Link>
              <a className="btn btn-outline-light btn-lg" href="tel:+13103703600">
                +1 (310) 370-3600
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
