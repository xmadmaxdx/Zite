import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Editor from './pages/Editor';

function Landing() {
  const [mounted, setMounted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>

      <div className="app-container">
        <nav className={`navbar animate-fade-in ${mounted ? '' : 'opacity-0'}`}>
          <div className="logo">
            <div className="logo-mark"></div>
            Zite
          </div>
          <div className="nav-links" style={{ display: 'flex', gap: '24px', alignItems: 'center', fontWeight: 500, color: 'var(--text-secondary)' }}>
            <span style={{ cursor: 'pointer' }}>Features</span>
            <span style={{ cursor: 'pointer' }}>Engine</span>
            <span style={{ cursor: 'pointer' }}>Docs</span>
            <button onClick={() => navigate('/auth')} className="btn-secondary" style={{ padding: '10px 24px' }}>Sign in</button>
          </div>
        </nav>

        <main className="hero-section">
          <div className="hero-content">
            <div className={`badge animate-fade-in delay-1 ${mounted ? '' : 'opacity-0'}`}>
              <span style={{ marginRight: '8px' }}>✨</span> Zite Web Engine 1.0
            </div>
            
            <h1 className={`hero-title animate-fade-in delay-2 ${mounted ? '' : 'opacity-0'}`}>
              Build websites at<br/>
              <span>Zero Gravity.</span>
            </h1>
            
            <p className={`hero-subtitle animate-fade-in delay-3 ${mounted ? '' : 'opacity-0'}`}>
              An AI-native developer environment. Generates perfect React code, manages your database, and deploys globally with absolute zero latency.
            </p>
            
            <div className={`hero-actions animate-fade-in delay-4 ${mounted ? '' : 'opacity-0'}`}>
              <button onClick={() => navigate('/auth')} className="btn-primary">Start Building Free</button>
              <button className="btn-secondary">Read the spec</button>
            </div>
          </div>

          <div className={`hero-visual perspective-container animate-fade-in delay-2 ${mounted ? '' : 'opacity-0'}`}>
            <div className="abstract-shape shape-1 glass-panel">
              <div className="mockup-header">
                <div className="mockup-dot"></div>
                <div className="mockup-dot"></div>
                <div className="mockup-dot"></div>
              </div>
              <div className="mockup-line medium"></div>
              <div className="mockup-line short"></div>
              <div style={{ marginTop: '24px' }}></div>
              <div className="mockup-line accent"></div>
              <div className="mockup-line medium"></div>
              <div className="mockup-line"></div>
              <div className="mockup-line short"></div>
              
              <div style={{
                marginTop: 'auto',
                background: 'rgba(255,255,255,0.8)',
                borderRadius: '16px',
                padding: '16px',
                boxShadow: 'var(--shadow-sm)',
                transform: 'translateZ(20px)',
                border: '1px solid rgba(255,255,255,1)'
              }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--accent-color)', fontWeight: 600 }}>Zero Latency</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, marginTop: '4px' }}>Compiled execution</div>
              </div>
            </div>

            <div className="abstract-shape shape-2"></div>
            <div className="abstract-shape shape-3 glass-panel" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--accent-color)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="4 7 4 4 20 4 20 7"></polyline>
                  <line x1="9" y1="20" x2="15" y2="20"></line>
                  <line x1="12" y1="4" x2="12" y2="20"></line>
                </svg>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/editor" element={<Editor />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
