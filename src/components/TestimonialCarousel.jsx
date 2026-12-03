import { useEffect, useState } from 'react';
import { TESTIMONIALS } from '../data/shipmateData';

export default function TestimonialCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 6500);
    return () => clearInterval(id);
  }, [paused]);

  const prev = () => setIndex((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const next = () => setIndex((i) => (i + 1) % TESTIMONIALS.length);

  return (
    <div
      className="testimonial-stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {TESTIMONIALS.map((item, i) => (
        <div key={item.author} className={`testimonial-slide${i === index ? ' active' : ''}`}>
          <div className="testimonial-logo-wrap">
            <img src={item.logo} alt={item.alt} loading="lazy" />
          </div>
          <div>
            <p className="testimonial-quote">{item.quote}</p>
            <div className="testimonial-author">{item.author}</div>
            <div className="testimonial-role">{item.role}</div>
          </div>
        </div>
      ))}

      <div className="carousel-controls">
        <div className="carousel-dots" role="tablist" aria-label="Testimonial slides">
          {TESTIMONIALS.map((item, i) => (
            <button
              key={item.author}
              className={`carousel-dot${i === index ? ' active' : ''}`}
              type="button"
              aria-label={`Slide ${i + 1}`}
              aria-selected={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <div className="carousel-arrows">
          <button className="icon-btn" type="button" onClick={prev} aria-label="Previous testimonial">
            &larr;
          </button>
          <button className="icon-btn" type="button" onClick={next} aria-label="Next testimonial">
            &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
