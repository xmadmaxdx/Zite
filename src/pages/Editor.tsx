import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { streamChat, parseZiteFiles, writeFilesToBackend, type ChatMessage, type ZiteFile } from '../lib/streamChat';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

/* ═══════════════════════════════════════════════════════
   THINKING BLOCK — Pure UI State, No Tag Parsing
   Completely decoupled from AI response content.
   Timer is driven by a `seconds` prop, not an internal counter.
   ═══════════════════════════════════════════════════════ */
const ThinkingBlock = ({ seconds, isOpen, onToggle, children }: {
  seconds: number;
  isOpen: boolean;
  onToggle: () => void;
  children?: React.ReactNode;
}) => (
  <div className="thinking-block">
    <div
      className={`thinking-header ${isOpen ? 'open' : ''}`}
      onClick={onToggle}
    >
      <svg
        width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2.5"
        style={{ transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
      >
        <polyline points="9 18 15 12 9 6" />
      </svg>
      <span>Thought for {seconds}s</span>
    </div>
    {isOpen && children && (
      <div className="thinking-content" style={{ 
        padding: '12px', 
        fontSize: '0.85rem', 
        borderLeft: '2px solid rgba(0,0,0,0.05)',
        marginLeft: '6px',
        color: '#64748b',
        animation: 'fadeIn 0.2s ease-out'
      }}>
        {children}
      </div>
    )}
  </div>
);

/* ═══════════════════════════════════════════════════════
   FILE STATUS CARD — Shows "Created index.html  0 → 120+"
   ═══════════════════════════════════════════════════════ */
const FileStatusCard = ({ filename, lineCount, isNew }: { filename: string; lineCount: number; isNew: boolean }) => (
  <div className="file-status-card">
    <div className="icon">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    </div>
    <div className="info">
      <div className="filename">{filename}</div>
      <div className="meta">
        <span className={`badge ${isNew ? 'created' : 'edited'}`}>{isNew ? 'created' : 'edited'}</span>
        <span>0 → {lineCount}+</span>
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════════════════════
   STRIP THINKING TAGS — Safety net to remove any leftover
   <zite_thought> tags the AI might still output.
   ═══════════════════════════════════════════════════════ */
function sanitizeThought(text: string): string {
  if (!text) return '';
  // Remove any code blocks (Markdown style)
  let cleaned = text.replace(/```[\s\S]*?```/g, '');
  // Remove XML tags if any
  cleaned = cleaned.replace(/<[\s\S]*?>/g, '');
  // Remove orbital building tags
  cleaned = cleaned.replace(/\[ZITE_FILES\][\s\S]*/g, '');
  return cleaned.trim();
}

function stripThinkingTags(text: string): string {
  // Remove complete <zite_thought>...</zite_thought> blocks
  let cleaned = text.replace(/<zite_thought>[\s\S]*?<\/zite_thought>/g, '');
  // Remove any unclosed <zite_thought> tags
  cleaned = cleaned.replace(/<zite_thought>[\s\S]*/g, '');
  // Remove orphan closing tags
  cleaned = cleaned.replace(/<\/zite_thought>/g, '');
  return cleaned.trim();
}

/* ═══════════════════════════════════════════════════════
   ASSISTANT MESSAGE CONTENT
   Pure markdown renderer. Strips ZITE_FILES JSON and
   replaces it with FileStatusCards. No XML tag parsing.
   ═══════════════════════════════════════════════════════ */
const AssistantMessageContent = ({ content, thought, existingFiles, showThinking, displaySeconds, isThoughtOpen, onToggleThought }: { 
  content: string; 
  thought?: string; 
  existingFiles: string[];
  showThinking: boolean;
  displaySeconds: number;
  isThoughtOpen: boolean;
  onToggleThought: () => void;
}) => {
  // First, strip any thinking tags (safety net)
  const cleaned = stripThinkingTags(content);
  
  return (
    <div className="assistant-response-wrapper">
      {showThinking && (
        <ThinkingBlock 
          seconds={displaySeconds} 
          isOpen={isThoughtOpen}
          onToggle={onToggleThought}
        >
          {thought && (
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
              {sanitizeThought(thought)}
            </ReactMarkdown>
          )}
        </ThinkingBlock>
      )}

      {/* Render cleaned content */}
      <AssistantBody content={cleaned} existingFiles={existingFiles} />
    </div>
  );
};

const AssistantBody = ({ content, existingFiles }: { content: string; existingFiles: string[] }) => {
  if (!content) return null;

  // Check for ZITE_FILES JSON block
  const ziteMatch = content.match(/```json\s*\[ZITE_FILES\]\s*([\s\S]*?)```/);
  if (ziteMatch) {
    const beforeBlock = content.substring(0, content.indexOf('```json'));
    const endOfBlock = content.indexOf('```', content.indexOf('```json') + 6);
    const afterBlock = endOfBlock >= 0 ? content.substring(endOfBlock + 3) : '';

    let fileCards: any = null;
    try {
      const files = JSON.parse(ziteMatch[1].trim());
      if (Array.isArray(files)) {
        fileCards = (
          <div className="file-status-group" style={{ margin: '12px 0' }}>
            {files.map((file: any, j: number) => {
              const lineCount = (file.content || '').split(/\\n|\n/).length;
              const isNew = !existingFiles.includes(file.filename);
              return <FileStatusCard key={j} filename={file.filename} lineCount={lineCount} isNew={isNew} />;
            })}
          </div>
        );
      }
    } catch {
      fileCards = <div style={{ color: '#64748b', fontSize: '0.85rem', padding: '8px 0' }}>Writing files...</div>;
    }

    return (
      <>
        {beforeBlock.trim() && <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{beforeBlock}</ReactMarkdown>}
        {fileCards}
        {afterBlock.trim() && <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{afterBlock}</ReactMarkdown>}
      </>
    );
  }

  return <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>{content}</ReactMarkdown>;
};

/* --- FILE ICON HELPER --- */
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
};

const renderFileTree = (files: ZiteFile[], activeFile: string | null, onSelect: (f: ZiteFile) => void) => {
  const grouped: Record<string, ZiteFile[]> = {};
  for (const f of files) {
    const parts = f.filename.split('/');
    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
    if (!grouped[dir]) grouped[dir] = [];
    grouped[dir].push(f);
  }

  return Object.entries(grouped).map(([dir, dirFiles]) => (
    <div key={dir}>
      {dir !== '.' && (
        <div className="file-tree-item" style={{ paddingLeft: '16px' }}>
          <FileIcon type="folder" />
          <span className="file-name" style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{dir}</span>
        </div>
      )}
      {dirFiles.map((f, i) => {
        const name = f.filename.split('/').pop()!;
        return (
          <div
            key={i}
            className={`file-tree-item ${activeFile === f.filename ? 'active' : ''}`}
            style={{ paddingLeft: dir !== '.' ? '32px' : '16px', cursor: 'pointer' }}
            onClick={() => onSelect(f)}
          >
            <FileIcon type="file" />
            <span className="file-name">{name}</span>
          </div>
        );
      })}
    </div>
  ));
};

/* ═══════════════════════════════════════════════════════
   M A I N  E D I T O R  C O M P O N E N T
   ═══════════════════════════════════════════════════════ */
export default function Editor() {
  const navigate = useNavigate();
  
  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: 'Zite Engine Initialized. What are we building today?' }
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState('Code');
  const [isTerminalFocused, setIsTerminalFocused] = useState(false);

  // ────── Thinking UI State (DECOUPLED from AI response) ──────
  const [thinkingSeconds, setThinkingSeconds] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [finalThinkingSeconds, setFinalThinkingSeconds] = useState<number | null>(null);
  const thinkingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const thinkingSecondsRef = useRef(0); // Always holds latest value for stopThinking

  // Project & File state (Level 2)
  const [projectId] = useState('demo');
  const [projectFiles, setProjectFiles] = useState<ZiteFile[]>([]);
  const [activeFile, setActiveFile] = useState<ZiteFile | null>(null);
  const [isWritingFiles, setIsWritingFiles] = useState(false);

  // Flexible UI State
  const [sidebarWidth, setSidebarWidth] = useState(380);
  const [explorerWidth, setExplorerWidth] = useState(240);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);
  const [isDraggingExplorer, setIsDraggingExplorer] = useState(false);
  const [viewMode, setViewMode] = useState<'both' | 'chat-only'>('both');
  
  // Auto-scroll chat to bottom
  // Using a ref to track the "total visual content" to avoid scrolling on UI toggles
  const lastContentLengthRef = useRef(0);
  const lastMessageCountRef = useRef(messages.length);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    const currentLength = (lastMsg?.content?.length || 0) + (lastMsg?.thought?.length || 0);
    const countChanged = messages.length !== lastMessageCountRef.current;
    const contentChanged = currentLength !== lastContentLengthRef.current;

    // Only scroll if message count changed OR content is actively streaming
    // This prevents scrolling when we just toggle thoughtOpen
    if (countChanged || (isStreaming && contentChanged)) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }

    lastContentLengthRef.current = currentLength;
    lastMessageCountRef.current = messages.length;
  }, [messages, isStreaming]);

  // Thinking timer — starts and stops based on isThinking state
  useEffect(() => {
    if (isThinking) {
      setThinkingSeconds(0);
      thinkingSecondsRef.current = 0;
      thinkingTimerRef.current = setInterval(() => {
        setThinkingSeconds(s => {
          const next = s + 1;
          thinkingSecondsRef.current = next; // Keep ref in sync
          return next;
        });
      }, 1000);
    } else {
      if (thinkingTimerRef.current) {
        clearInterval(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
    }
    return () => {
      if (thinkingTimerRef.current) {
        clearInterval(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
      }
    };
  }, [isThinking]);

  // Global Keydown Listener for Auto-Focus Chat Input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;
      if (isTerminalFocused) return;
      if (e.key.length === 1 || e.key === 'Backspace') {
        chatInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTerminalFocused]);

  // Resizable Logic
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingSidebar) {
        const newWidth = Math.max(300, Math.min(800, e.clientX));
        setSidebarWidth(newWidth);
      } else if (isDraggingExplorer) {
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

  // Stop thinking helper — uses ref to always get the latest seconds value
  const stopThinking = useCallback(() => {
    setIsThinking(false);
    setFinalThinkingSeconds(prev => prev ?? thinkingSecondsRef.current);
  }, []);

  /* ═══════════════════════════════════════════════════════
     handleSendMessage — Single-Pass Native Hardware Think -> Build Flow
     ═══════════════════════════════════════════════════════ */
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isStreaming) return;

    const userMsg: ChatMessage = { role: 'user', content: chatInput };
    const initialAssistantMsg: ChatMessage = { 
      role: 'assistant', 
      content: '', 
      thought: '', 
      thoughtOpen: true 
    };
    const updatedMessages = [...messages, userMsg];

    // Step 1: Initial UI State
    setMessages([...updatedMessages, initialAssistantMsg]);
    setChatInput('');
    setIsStreaming(true);
    setIsThinking(true);
    setFinalThinkingSeconds(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let fullContent = '';
      let fullThought = '';
      let hasStartedContent = false;

      await streamChat(
        updatedMessages,
        {
          onThoughtToken: (token: string) => {
            fullThought += token;
            setMessages(prev => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last.role === 'assistant') {
                updated[updated.length - 1] = { ...last, thought: fullThought };
              }
              return updated;
            });
          },
          onToken: (token: string) => {
            if (!hasStartedContent) {
              stopThinking();
              hasStartedContent = true;
            }
            fullContent += token;
            setMessages(prev => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last.role === 'assistant') {
                updated[updated.length - 1] = { ...last, content: fullContent };
              }
              return updated;
            });
          },
          onDone: async (finalText: string) => {
            setIsStreaming(false);
            abortRef.current = null;
            if (isThinking) stopThinking();

            const files = parseZiteFiles(finalText);
            if (files.length > 0) {
              setIsWritingFiles(true);
              const result = await writeFilesToBackend(projectId, files);
              setIsWritingFiles(false);

              if (result.success) {
                setProjectFiles(prev => {
                  const combined = [...prev];
                  for (const newFile of files) {
                    const idx = combined.findIndex(f => f.filename === newFile.filename);
                    if (idx >= 0) combined[idx] = newFile;
                    else combined.push(newFile);
                  }
                  return combined;
                });

                if (!activeFile && files.length > 0) {
                  setActiveFile(files[0]);
                }

                setMessages(prev => [...prev, { 
                  role: 'assistant', 
                  content: `✅ Successfully written **${result.written.length}** files to the container.` 
                }]);
              } else {
                setMessages(prev => [...prev, { 
                  role: 'assistant', 
                  content: `❌ Failed to write files: ${result.errors.join(', ')}` 
                }]);
              }
            }
          },
          onError: (err) => { throw new Error(err); }
        },
        controller.signal
      );

    } catch (err: any) {
      if (err.name === 'AbortError') return;
      stopThinking();
      setIsStreaming(false);
      setMessages(prev => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last.role === 'assistant') {
          updated[updated.length - 1] = { ...last, content: `⚠️ ${err.message}` };
        }
        return updated;
      });
    }
  };

  // Which seconds to display in the thinking block
  const displaySeconds = finalThinkingSeconds ?? thinkingSeconds;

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
          {messages.map((msg, idx) => {
            const isLastAssistant = msg.role === 'assistant' && idx === messages.length - 1;

            return (
              <div key={idx} className={`message-bubble ${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div className="avatar">
                    <div className="logo-mark" style={{ width: '24px', height: '24px', borderRadius: '6px' }}></div>
                  </div>
                )}
                <div className={`content ${msg.role === 'assistant' ? 'md-content' : ''}`}>
                  {/* Assistant Message Content (handles ThinkingBlock + Main Content) */}
                  {msg.role === 'assistant' ? (
                    <AssistantMessageContent 
                      content={msg.content} 
                      thought={msg.thought}
                      existingFiles={projectFiles.map(f => f.filename)}
                      showThinking={isLastAssistant ? (isThinking || finalThinkingSeconds !== null) : !!msg.thought}
                      displaySeconds={isLastAssistant ? displaySeconds : (finalThinkingSeconds || 0)}
                      isThoughtOpen={!!msg.thoughtOpen}
                      onToggleThought={() => {
                        setMessages(prev => {
                          const updated = [...prev];
                          updated[idx] = { ...updated[idx], thoughtOpen: !updated[idx].thoughtOpen };
                          return updated;
                        });
                      }}
                    />
                  ) : (
                    msg.content
                  )}

                  {isStreaming && idx === messages.length - 1 && msg.role === 'assistant' && msg.content && (
                    <span className="streaming-cursor">▊</span>
                  )}
                </div>
              </div>
            );
          })}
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
            ref={chatInputRef}
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={isStreaming ? 'Zite is thinking...' : 'Ask Zite to build something...'}
            className="chat-input"
            disabled={isStreaming}
            style={{
               boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
               border: '1px solid rgba(0,0,0,0.08)',
               opacity: isStreaming ? 0.6 : 1
            }}
          />
          {isStreaming ? (
            <button 
              type="button" 
              className="send-button" 
              onClick={() => abortRef.current?.abort()}
              style={{ background: '#ef4444' }}
              title="Stop generating"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" stroke="none">
                <rect x="6" y="6" width="12" height="12" rx="2"></rect>
              </svg>
            </button>
          ) : (
            <button type="submit" className="send-button" disabled={!chatInput.trim()}>
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
               </svg>
            </button>
          )}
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
            <div className="explorer-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Explorer</span>
              {isWritingFiles && (
                <div className="writing-indicator" title="Writing files to container...">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--accent-color)" strokeWidth="3" className="spin">
                    <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
                  </svg>
                </div>
              )}
            </div>
            <div className="file-tree">
              {projectFiles.length > 0 ? (
                renderFileTree(projectFiles, activeFile?.filename || null, (f) => setActiveFile(f))
              ) : (
                <div style={{ padding: '20px', fontSize: '0.8rem', color: '#64748b', textAlign: 'center' }}>
                  No files yet. Ask Zite to build something!
                </div>
              )}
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
                  {activeFile?.filename || 'Home.tsx'}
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
                <pre style={{ 
                  margin: 0, 
                  padding: '20px', 
                  flex: 1,
                  fontSize: '0.9rem', 
                  lineHeight: '1.6', 
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  whiteSpace: 'pre',
                  color: '#475569'
                }}>
                  <div className="code-content">
                    {activeFile ? (
                      activeFile.content.replace(/\\n/g, '\n').split('\n').map((line, i) => (
                        <div key={i} className="code-line" style={{ display: 'flex', gap: '16px' }}>
                          <span className="line-number" style={{ color: '#94a3b8', minWidth: '24px', textAlign: 'right', userSelect: 'none' }}>{i + 1}</span>
                          <span className="line-text">{line}</span>
                        </div>
                      ))
                    ) : (
                      <div className="empty-state" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.2, marginBottom: '16px' }}>
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                        </svg>
                        <p>Select a file to view code</p>
                      </div>
                    )}
                  </div>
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
