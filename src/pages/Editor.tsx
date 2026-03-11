import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/* --- FAKE FILE SYSTEM EXPERIMENT --- */
const fakeFileSystem = [
  { type: 'folder', name: 'src', children: [
    { type: 'folder', name: 'components', children: [
      { type: 'file', name: 'Navbar.tsx' },
      { type: 'file', name: 'Button.tsx' },
    ]},
    { type: 'folder', name: 'pages', children: [
      { type: 'file', name: 'Home.tsx', active: true },
      { type: 'file', name: 'About.tsx' }
    ]},
    { type: 'file', name: 'App.tsx' },
    { type: 'file', name: 'index.css' },
    { type: 'file', name: 'main.tsx' }
  ]},
  { type: 'folder', name: 'public', children: [
    { type: 'file', name: 'vite.svg' }
  ]},
  { type: 'file', name: 'package.json' },
  { type: 'file', name: 'instructions.md' },
];

const FileIcon = ({ type }: { type: string }) => {
  if (type === 'folder') return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
    </svg>
  );
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <polyline points="14 2 14 8 20 8"></polyline>
    </svg>
  );
}

const renderTree = (nodes: any[], depth = 0) => {
  return nodes.map((node, i) => (
    <div key={i}>
      <div 
        className={`file-tree-item ${node.active ? 'active' : ''}`}
        style={{ paddingLeft: `${(depth * 12) + 16}px` }}
      >
        <FileIcon type={node.type} />
        <span className="file-name">{node.name}</span>
      </div>
      {node.children && renderTree(node.children, depth + 1)}
    </div>
  ));
};

export default function Editor() {
  const navigate = useNavigate();
  
  // Fake state for Level 0
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Zite Engine Initialized. What are we building today?' }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState('Code'); // 'Code' | 'Preview'
  const [isTerminalFocused, setIsTerminalFocused] = useState(false);

  // Flexible UI State
  const [sidebarWidth, setSidebarWidth] = useState(380);
  const [explorerWidth, setExplorerWidth] = useState(240);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingExplorer, setIsDraggingExplorer] = useState(false);
  const [viewMode, setViewMode] = useState<'both' | 'chat-only'>('both');
  
  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Resizable Logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingSidebar) {
        const newWidth = Math.max(300, Math.min(800, e.clientX));
        setSidebarWidth(newWidth);
      } else if (isDraggingExplorer) {
        // Calculate width starting from the sidebar's right edge
        const newWidth = Math.max(150, Math.min(400, e.clientX - sidebarWidth));
        setExplorerWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingSidebar(false);
      setIsDraggingExplorer(false);
    };

    if (isDraggingSidebar || isDraggingExplorer) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingSidebar, isDraggingExplorer, sidebarWidth]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    // Add user message
    const newMessages = [...messages, { role: 'user', content: chatInput }];
    setMessages(newMessages);
    setChatInput('');

    // Fake AI Response for Level 0 testing
    setTimeout(() => {
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Acknowledged: "${chatInput}". I am currently operating in Level 0 Sandbox mode. No backend connection is active yet.` 
      }]);
    }, 600);
  };

  return (
    <div className="editor-layout" style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      
      {/* COLUMN 1: AI Chat Sidebar */}
      <div 
        className="chat-sidebar" 
        style={{ 
          width: viewMode === 'chat-only' ? '100vw' : `${sidebarWidth}px`,
          flexShrink: 0,
          transition: isDraggingSidebar ? 'none' : 'width 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
      >
        <div className="sidebar-header" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button onClick={() => navigate('/dashboard')} className="icon-button" title="Back to Dashboard">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
            <div className="logo" style={{ fontSize: '1.2rem' }}>
              Zite Zero
            </div>
          </div>
          
          <div className="view-toggles" style={{ padding: '4px', background: 'rgba(0,0,0,0.05)', borderRadius: '8px', display: 'flex' }}>
             <button 
                className={`toggle-btn ${viewMode === 'both' ? 'active' : ''}`} 
                onClick={() => setViewMode('both')}
                style={{ padding: '4px 8px', borderRadius: '6px' }}
                title="Split View"
             >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>
             </button>
             <button 
                className={`toggle-btn ${viewMode === 'chat-only' ? 'active' : ''}`} 
                onClick={() => setViewMode('chat-only')}
                style={{ padding: '4px 8px', borderRadius: '6px' }}
                title="Chat Only"
             >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
             </button>
          </div>
        </div>

        <div className="chat-messages" style={{ 
          maxWidth: viewMode === 'chat-only' ? '800px' : '100%', 
          margin: viewMode === 'chat-only' ? '0 auto' : '0',
          width: '100%'
        }}>
          {messages.map((msg, idx) => (
            <div key={idx} className={`message-bubble ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="avatar">
                  <div className="logo-mark" style={{ width: '24px', height: '24px', borderRadius: '6px' }}></div>
                </div>
              )}
              <div className="content">{msg.content}</div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <form className="chat-input-container" onSubmit={handleSendMessage} style={{
          maxWidth: viewMode === 'chat-only' ? '800px' : '100%',
          margin: viewMode === 'chat-only' ? '0 auto' : '0',
          width: '100%',
          borderTop: 'none',
          background: 'transparent'
        }}>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask Zite to build something..."
            className="chat-input"
            style={{
               boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
               border: '1px solid rgba(0,0,0,0.08)'
            }}
          />
          <button type="submit" className="send-button" disabled={!chatInput.trim()}>
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </form>
      </div>

      {/* DRAGGABLE SEPARATOR 1: Sidebar | Workspace */}
      {viewMode === 'both' && (
        <div 
          className="resizer"
          onMouseDown={() => setIsDraggingSidebar(true)}
          style={{
            width: '6px',
            margin: '0 -3px',
            cursor: 'col-resize',
            position: 'relative',
            zIndex: 30,
            background: 'transparent'
          }}
        >
          <div style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            bottom: 0,
            width: '1px',
            background: isDraggingSidebar ? 'var(--accent-color)' : 'rgba(0,0,0,0.08)',
            boxShadow: isDraggingSidebar ? '0 0 10px var(--accent-color)' : 'none',
            transition: 'all 0.2s',
            pointerEvents: 'none'
          }} />
        </div>
      )}

      {/* COLUMN 2: File Explorer */}
      {viewMode === 'both' && activeTab === 'Code' && (
        <>
          <div className="file-explorer" style={{ 
            width: `${explorerWidth}px`, 
            flexShrink: 0,
            background: 'rgba(255,255,255,0.4)',
            borderRight: '1px solid rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            <div className="explorer-header">
              <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Explorer</span>
            </div>
            <div className="file-tree">
              {renderTree(fakeFileSystem)}
            </div>
          </div>

          {/* DRAGGABLE SEPARATOR 2: Explorer | Main */}
          <div 
            className="resizer"
            onMouseDown={() => setIsDraggingExplorer(true)}
            style={{
              width: '6px',
              margin: '0 -3px',
              cursor: 'col-resize',
              position: 'relative',
              zIndex: 30,
              background: 'transparent'
            }}
          >
            <div style={{
              position: 'absolute',
              left: '50%',
              top: 0,
              bottom: 0,
              width: '1px',
              background: isDraggingExplorer ? 'var(--accent-color)' : 'rgba(0,0,0,0.08)',
              boxShadow: isDraggingExplorer ? '0 0 10px var(--accent-color)' : 'none',
              transition: 'all 0.2s',
              pointerEvents: 'none'
            }} />
          </div>
        </>
      )}

      {/* COLUMN 3: Workspace Area (Code + Terminal + Preview) */}
      {viewMode === 'both' && (
        <div className="workspace-area" style={{ 
          flex: 1, 
          minWidth: '400px',
          transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          
          {/* Workspace Toolbar */}
          <div className="workspace-toolbar">
            <div className="file-tabs">
              {activeTab === 'Code' && (
                <div className="file-tab active" style={{ animation: 'fadeIn 0.2s ease-out' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                  </svg>
                  Home.tsx
                </div>
              )}
            </div>
            <div className="view-toggles">
              <button className={`toggle-btn ${activeTab === 'Code' ? 'active' : ''}`} onClick={() => setActiveTab('Code')}>Code</button>
              <button className={`toggle-btn ${activeTab === 'Preview' ? 'active' : ''}`} onClick={() => setActiveTab('Preview')}>Preview</button>
            </div>
          </div>

          {/* Code/Preview Panel */}
          <div className="main-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {activeTab === 'Code' ? (
              <div className="fake-editor" style={{ flex: 1, overflow: 'auto', display: 'flex' }}>
                <div className="line-numbers">
                  {[...Array(20)].map((_, i) => <div key={i}>{i + 1}</div>)}
                </div>
                <pre className="code-content" style={{ 
                  margin: 0, 
                  padding: '20px', 
                  fontSize: '0.9rem', 
                  lineHeight: '1.6', 
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  whiteSpace: 'pre',
                  color: '#475569'
                }}>
                  <div className="line"><span className="comment">{'// Level 0: Static Shell Editor Placeholder'}</span></div>
                  <div className="line"><span className="tag">{'export default function'}</span> <span className="function">Home</span>() {'{'}</div>
                  <div className="line">  <span className="tag">{'return'}</span> (</div>
                  <div className="line">    <span className="tag">{'<div'}</span> <span className="attr">className</span>=<span className="string">"p-8"</span><span className="tag">{'>'}</span></div>
                  <div className="line">      <span className="tag">{'<h1'}</span> <span className="attr">className</span>=<span className="string">"text-4xl font-bold"</span><span className="tag">{'>'}</span></div>
                  <div className="line">        Welcome to Zite Builder</div>
                  <div className="line">      <span className="tag">{'</h1>'}</span></div>
                  <div className="line">      <span className="tag">{'<p'}</span> <span className="attr">className</span>=<span className="string">"mt-4 text-slate-600"</span><span className="tag">{'>'}</span></div>
                  <div className="line">        The AI has not written any code yet.</div>
                  <div className="line">        You are currently viewing the placeholder editor.</div>
                  <div className="line">      <span className="tag">{'</p'}</span><span className="tag">{'>'}</span></div>
                  <div className="line">    <span className="tag">{'</div'}</span><span className="tag">{'>'}</span></div>
                  <div className="line">  );</div>
                  <div className="line">{'}'}</div>
                  <div className="line"></div>
                  <div className="line"><span className="comment">{'// This area will be replaced by Monaco Editor in Phase 4'}</span></div>
                </pre>
              </div>
            ) : (
              <div className="fake-preview" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                 <div className="browser-bar">
                   <div className="browser-dots">
                     <div className="dot red"></div>
                     <div className="dot yellow"></div>
                     <div className="dot green"></div>
                   </div>
                   <div className="browser-url">localhost:3000</div>
                 </div>
                 <div className="browser-content" style={{ flex: 1, background: 'white' }}>
                   <div style={{ padding: '60px', textAlign: 'center' }}>
                     <h2 style={{ fontSize: '2.5rem', marginBottom: '16px' }}>Preview Placeholder</h2>
                     <p style={{ color: '#64748b', fontSize: '1.1rem' }}>The dev server is starting up in the background...</p>
                     
                     <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '20px' }}>
                        <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', width: '200px' }}>
                           <div style={{ height: '40px', background: '#e2e8f0', borderRadius: '6px', marginBottom: '12px' }}></div>
                           <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '4px', width: '60%' }}></div>
                        </div>
                        <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', width: '200px' }}>
                           <div style={{ height: '40px', background: '#e2e8f0', borderRadius: '6px', marginBottom: '12px' }}></div>
                           <div style={{ height: '10px', background: '#f1f5f9', borderRadius: '4px', width: '80%' }}></div>
                        </div>
                     </div>
                   </div>
                 </div>
              </div>
            )}
          </div>

          {/* Terminal Panel */}
          <div 
            className={`terminal-panel ${isTerminalFocused ? 'focused' : ''}`}
            tabIndex={0}
            onFocus={() => setIsTerminalFocused(true)}
            onBlur={() => setIsTerminalFocused(false)}
          >
            <div className="terminal-header">
              <span>Terminal</span>
              <span>bash /home/user/projects/demo</span>
            </div>
            <div className="terminal-content">
              <div className="log-line system">Zite PTY Terminal Initialized (Level 0)</div>
              <div className="log-line">Waiting for socket connection...</div>
              <div className="log-line action">
                <span className="prompt">$</span> 
                <span className={`cursor ${isTerminalFocused ? 'blink' : ''}`}></span>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
