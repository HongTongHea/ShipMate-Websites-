import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IMAGES } from '../data/shipmateData';
import { ArrowIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function CareersPage() {
  useDocumentTitle('Careers at ShipMate');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [expertise, setExpertise] = useState('Dangerous Goods Instruction / Training');
  const [message, setMessage] = useState('');
  const [submittedBy, setSubmittedBy] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedBy(name.trim());
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.trainingTeam}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <span>Careers</span></div>
          <span className="eyebrow eyebrow-dark">Join ShipMate, Inc.</span>
          <h1>Careers in Dangerous Goods Compliance</h1>
          <p className="lead">
            Help organizations around the world ship safely, protect the environment, and master domestic and
            international regulations.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="section-header centered">
            <span className="eyebrow eyebrow-navy">Employee Benefits</span>
            <h2>Why Work at ShipMate?</h2>
            <p className="lead">
              We support our instructional, engineering, and administrative team with competitive benefits and modern
              workplace flexibility.
            </p>
          </Reveal>

          <Reveal className="grid-4">
            <div className="card">
              <div className="icon-box green"><strong>01</strong></div>
              <h4>401(k) Plan</h4>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Long-term retirement savings support to invest in your future.</p>
            </div>
            <div className="card">
              <div className="icon-box"><strong>02</strong></div>
              <h4>Remote Work Options</h4>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Flexible remote and hybrid roles alongside our Sisters, Oregon headquarters.</p>
            </div>
            <div className="card">
              <div className="icon-box green"><strong>03</strong></div>
              <h4>Paid Time Off (PTO)</h4>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Generous paid time off to recharge and maintain healthy work-life balance.</p>
            </div>
            <div className="card">
              <div className="icon-box"><strong>04</strong></div>
              <h4>Health Insurance</h4>
              <p className="text-muted" style={{ fontSize: '0.9rem' }}>Comprehensive insurance coverage supporting you and your family.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="split-grid" style={{ alignItems: 'start' }}>
            <Reveal>
              <span className="eyebrow">Current Openings</span>
              <h2>General Talent Application</h2>
              <div className="card" style={{ borderLeft: '4px solid var(--navy-800)', marginBottom: 20 }}>
                <h4 style={{ marginBottom: 6 }}>No Job Postings Currently Open</h4>
                <p className="text-muted" style={{ fontSize: '0.92rem' }}>
                  While we do not have specific open postings at this moment, we are always glad to connect with
                  experienced dangerous goods instructors, DGSA/CHMM consultants, GHS SDS authors, and client support
                  professionals.
                </p>
              </div>
              <p className="text-muted">Submit your information using the form and we will keep your profile on file for upcoming opportunities.</p>
            </Reveal>

            <Reveal className="form-card">
              <h3 style={{ marginBottom: 16 }}>Submit General Application</h3>
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="car-name">Full Name *</label>
                    <input className="form-control" id="car-name" value={name} onChange={(e) => setName(e.target.value)} type="text" required placeholder="Your Name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="car-email">Email *</label>
                    <input className="form-control" id="car-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required placeholder="you@email.com" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="car-area">Area of Expertise</label>
                  <select className="form-control" id="car-area" value={expertise} onChange={(e) => setExpertise(e.target.value)}>
                    <option>Dangerous Goods Instruction / Training</option>
                    <option>Regulatory Consulting (DOT / IATA / IMDG)</option>
                    <option>SDS Authoring / GHS / WERCS</option>
                    <option>Software / HazDox™ Technical Support</option>
                    <option>Client Services &amp; Administration</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="car-bio">Credentials &amp; Background</label>
                  <textarea className="form-control" id="car-bio" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Share certifications (DGSA, CHMM, CDGP, CET) and relevant experience..." />
                </div>
                <button className="btn btn-primary" type="submit" style={{ width: '100%' }}>
                  Submit Application <ArrowIcon />
                </button>
                {submittedBy !== null && (
                  <div className="form-feedback show" role="status">
                    <strong>Application Received{submittedBy ? `, ${submittedBy}` : ''}!</strong> Thank you for your interest in ShipMate, Inc. We have saved your profile for upcoming roles.
                  </div>
                )}
              </form>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
