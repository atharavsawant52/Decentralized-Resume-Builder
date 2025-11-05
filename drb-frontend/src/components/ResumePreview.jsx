import React, { useRef, useState } from 'react';
import { motion } from '../lib/motion';
import { exportElementToPdf, exportResumeToPdf } from '../utils/exportPdf';

export default function ResumePreview({ data }) {
  if (!data) return <div className="card">No preview</div>;
  const {
    name,
    wallet,
    headline,
    education = [],
    experience = [],
    projects = [],
    skills = [],
    contact = {}
  } = data;

  const ref = useRef(null);
  const [exporting, setExporting] = useState('');

  const onDownload = async () => {
    setExporting('Preparing...');
    await exportResumeToPdf('resume-print', `${name || 'Resume'}.pdf`);
    setExporting('');
  };

  const skillsText = skills && skills.length ? skills.join(', ') : '';

  return (
    <div>
      <div className="no-print right mb-2">
        <button className="btn" onClick={onDownload} aria-label="Download PDF">{exporting ? exporting : 'Download PDF'}</button>
      </div>
      <motion.div
        id="resume-print"
        ref={ref}
        className="resume-preview resume-a4"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="resume-header" style={{ color: '#000' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>{name || 'Your Name'}</h1>
          <div style={{ color: '#000', marginTop: 4 }}>{headline || ''}</div>
          <div style={{ color: '#000', fontSize: 12, marginTop: 2 }}>
            {contact.email ? ` • Email: ${contact.email}` : null}
            {contact.phone ? ` • Phone: ${contact.phone}` : null}
          </div>
        </div>

        <hr style={{ border: '0', borderTop: '1px solid #000', margin: '10px 0' }} />

        <section style={{ marginTop: 8 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#000' }}>Skills</h2>
          <p style={{ margin: '6px 0 0 0', color: '#000' }}>{skillsText || 'Add your skills'}</p>
        </section>

        <hr style={{ border: '0', borderTop: '1px solid #000', margin: '10px 0' }} />

        <section style={{ marginTop: 8 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#000' }}>Experience</h2>
          {experience.length ? experience.map((e, i) => (
            <div key={i} style={{ marginTop: 6, color: '#000' }}>
              <div style={{ fontWeight: 600 }}>
                {e.title} {e.company ? ` @ ${e.company}` : ''}
              </div>
              <div style={{ fontSize: 12 }}>
                {e.from || ''} {e.to ? `- ${e.to}` : ''}
              </div>
              {e.description && <p style={{ margin: '4px 0 0 0' }}>{e.description}</p>}
            </div>
          )) : <div style={{ color: '#000' }}>Add your experience</div>}
        </section>

        <hr style={{ border: '0', borderTop: '1px solid #000', margin: '10px 0' }} />

        <section style={{ marginTop: 8 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#000' }}>Education</h2>
          {education.length ? education.map((ed, i) => (
            <div key={i} style={{ marginTop: 6, color: '#000' }}>
              <div style={{ fontWeight: 600 }}>
                {ed.degree} {ed.school ? ` @ ${ed.school}` : ''}
              </div>
              <div style={{ fontSize: 12 }}>
                {ed.from || ''} {ed.to ? `- ${ed.to}` : ''}
              </div>
            </div>
          )) : <div style={{ color: '#000' }}>Add your education</div>}
        </section>

        <hr style={{ border: '0', borderTop: '1px solid #000', margin: '10px 0' }} />

        <section style={{ marginTop: 8 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#000' }}>Projects</h2>
          {projects.length ? projects.map((p, i) => (
            <div key={i} style={{ marginTop: 6, color: '#000' }}>
              <div style={{ fontWeight: 600 }}>
                {p.name} {p.link ? <a href={p.link} target="_blank" rel="noreferrer">↗</a> : null}
              </div>
              {p.desc && <p style={{ margin: '4px 0 0 0' }}>{p.desc}</p>}
            </div>
          )) : <div style={{ color: '#000' }}>Add your projects</div>}
        </section>
      </motion.div>
    </div>
  );
}
