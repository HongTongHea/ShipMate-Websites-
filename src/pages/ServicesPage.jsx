import { Link } from 'react-router-dom';
import { IMAGES, SERVICES_LIST } from '../data/shipmateData';
import { ArrowIcon } from '../components/Icons';
import Reveal from '../components/Reveal';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function ServicesPage() {
  useDocumentTitle('Products & Services');

  return (
    <>
      <section className="page-hero">
        <div className="page-hero-bg" style={{ backgroundImage: `url('${IMAGES.bgServicesIntermodal}')` }} />
        <div className="container page-hero-inner">
          <div className="breadcrumb"><Link to="/">Home</Link> <span>/</span> <span>Products &amp; Services</span></div>
          <span className="eyebrow eyebrow-dark">We&rsquo;re Here For You</span>
          <h1>Products &amp; Services</h1>
          <p className="lead">
            ShipMate&trade; provides a comprehensive suite of dangerous goods software, training, legal, consulting,
            and compliance product solutions tailored to small and enterprise shippers alike.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal className="grid-3">
            {SERVICES_LIST.map((svc) => (
              <article key={svc.to} className="card card-media">
                <div className="card-thumb">
                  <img src={svc.img} alt={svc.title} loading="lazy" />
                </div>
                <div className="card-body">
                  <span className="eyebrow" style={{ marginBottom: 10, alignSelf: 'flex-start' }}>{svc.badge}</span>
                  <h3>{svc.title}</h3>
                  <p className="text-muted" style={{ fontSize: '0.93rem' }}>{svc.desc}</p>
                  <Link className="card-footer-link" to={svc.to}>Learn More <ArrowIcon /></Link>
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal className="cta-band">
            <div>
              <h2>Need a customized compliance package?</h2>
              <p>
                All HazDox&trade; deployments, consulting engagements, SDS authoring projects, and bulk compliance
                orders are quoted specifically to your product list and transport modes.
              </p>
            </div>
            <div className="btn-group">
              <Link className="btn btn-primary btn-lg" to="/contact">Request a Custom Quote <ArrowIcon /></Link>
              <a className="btn btn-outline-light btn-lg" href="tel:+13103703600">+1 (310) 370-3600</a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
