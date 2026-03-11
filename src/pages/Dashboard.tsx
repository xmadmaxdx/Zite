import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export default function Dashboard() {
  const navigate = useNavigate();

  useEffect(() => {
    // Basic protection route checking
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
      }
    };
    checkAuth();
  }, [navigate]);

  return (
    <div className="app-container" style={{ minHeight: '100vh', overflow: 'hidden', position: 'relative' }}>
        
      {/* Heavy 3D Background Lighting for Premium Feel */}
      <div className="bg-orb orb-1" style={{ width: '800px', height: '800px', top: '-400px', left: '10%', opacity: 0.2 }}></div>
      <div className="bg-orb orb-2" style={{ top: '20%', right: '-20%', background: 'rgba(0, 50, 255, 0.05)' }}></div>

      {/* Dashboard Top Nav */}
      <nav className="navbar" style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '24px', paddingTop: '24px' }}>
        <div className="logo">
          <div className="logo-mark" style={{ width: '28px', height: '28px' }}></div>
          Dashboard
        </div>
        <div className="nav-links" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <button 
            onClick={async () => {
              await supabase.auth.signOut();
              navigate('/');
            }}
            className="btn-secondary" 
            style={{ padding: '8px 16px', fontSize: '0.875rem', boxShadow: 'none', border: 'none' }}
          >
            Sign out
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ marginTop: '60px', zIndex: 10, position: 'relative' }}>
        
        <header style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '3rem', letterSpacing: '-0.04em', color: 'var(--text-primary)', marginBottom: '12px' }}>
            Your Projects
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            Select a workspace to enter the Zero-Gravity engine.
          </p>
        </header>

        {/* Empty State / Projects Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '24px'
        }}>
          
          {/* Create New Project Card */}
          <div className="glass-panel" style={{
            height: '240px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            border: '2px dashed rgba(0, 102, 255, 0.3)',
            background: 'rgba(255, 255, 255, 0.4)',
            boxShadow: 'none',
            transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.border = '2px solid var(--accent-color)';
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.8)';
            e.currentTarget.style.transform = 'translateY(-5px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-floating)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.border = '2px dashed rgba(0, 102, 255, 0.3)';
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.4)';
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = 'none';
          }}
          onClick={() => {
            navigate('/editor');
          }}
          >
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              background: 'rgba(0, 102, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              color: 'var(--accent-color)'
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </div>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--accent-color)', marginBottom: '4px' }}>New Project</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Bootstrap an AI container</p>
          </div>

        </div>

      </main>

    </div>
  );
}
