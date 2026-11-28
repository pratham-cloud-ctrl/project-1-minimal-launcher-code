import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, CheckCircle2, Trash2, Camera, Phone, Search, Users, RotateCcw } from 'lucide-react';

interface AppSimulatorProps {
  appId: string;
  appName: string;
  onExit: (usedTimeSeconds: number) => void;
  theme: 'light' | 'dark';
}

interface NoteItem {
  id: string;
  title: string;
  content: string;
}

export const AppSimulator: React.FC<AppSimulatorProps> = ({
  appId,
  appName,
  onExit,
  theme,
}) => {
  const [startTime] = useState(Date.now());
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // General App Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const handleExit = () => {
    // Report elapsed time back to update stats
    onExit(sessionSeconds);
  };

  // --- Notion Notepad State ---
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    const stored = localStorage.getItem('min_notes');
    return stored ? JSON.parse(stored) : [
      { id: '1', title: 'Intentions', content: 'Today I will avoid grabbing my phone immediately upon waking up.' },
      { id: '2', title: 'Deep Focus Books', content: 'Read Cal Newport: Digital Minimalism.' }
    ];
  });
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const saveNotes = (updated: NoteItem[]) => {
    setNotes(updated);
    localStorage.setItem('min_notes', JSON.stringify(updated));
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    const newNote: NoteItem = {
      id: Date.now().toString(),
      title: noteTitle,
      content: noteContent
    };
    const updated = [newNote, ...notes];
    saveNotes(updated);
    setNoteTitle('');
    setNoteContent('');
  };

  const handleDeleteNote = (id: string) => {
    const updated = notes.filter(n => n.id !== id);
    saveNotes(updated);
  };


  // --- Camera View State & Logic ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (appId === 'camera') {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setStreamActive(true);
          }
        })
        .catch(err => {
          console.warn("Camera frame capture blocked:", err);
          setCameraError("Camera unavailable or permission denied. Displaying mockup viewfinder.");
        });
    }

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [appId]);


  // --- Phone Call State & Logic ---
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dialingState, setDialingState] = useState<'idle' | 'calling' | 'connected'>('idle');
  const keyButtons = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

  const triggerCall = () => {
    if (!phoneNumber) return;
    setDialingState('calling');
    setTimeout(() => {
      setDialingState('connected');
    }, 2000);
  };

  const terminateCall = () => {
    setDialingState('idle');
    setPhoneNumber('');
  };


  // --- Browser Mock state ---
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<string | null>(null);

  const performSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    // Funny, delightful minimalist browser answers targeting mindless surfing
    const responses = [
      `Searching: "${searchQuery}"...\n\nResult: 100% of human wisdom suggests that the answer is already within you, or can wait until you are back on a desktop. Go breathe instead!`,
      `Searching: "${searchQuery}"...\n\nDigital Detox Protocol:\nAsk yourself, is this query absolutely crucial, or is it an automatic twitch to fill 3 seconds of buffer space?`,
      `Searching: "${searchQuery}"...\n\nRecommended Action: Go outside and examine the real-world representation of this topic. Nature is running at 120 FPS.`,
    ];
    setSearchResult(responses[Math.floor(Math.random() * responses.length)]);
  };


  // --- Messages mock ---
  const [messageText, setMessageText] = useState('');
  const [messagesLog, setMessagesLog] = useState([
    { sender: 'Mom', text: 'Are you coming over for dinner? Turn off your phone and let me know!', time: '11:20 AM' },
    { sender: 'You', text: 'Yes, setting up launcher focus mode right now.', time: '11:25 AM' }
  ]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    const newMsg = { sender: 'You', text: messageText, time: 'Just now' };
    setMessagesLog(prev => [...prev, newMsg]);
    setMessageText('');

    // Auto mock reply with digital detox wisdom
    setTimeout(() => {
      const autoreply = {
        sender: 'Detox Counselor',
        text: 'This is a peaceful automated counselor. Keep your conversations short. Real warmth resides in voices, not pixels.',
        time: 'Just now'
      };
      setMessagesLog(prev => [...prev, autoreply]);
    }, 1500);
  };


  // --- Tic-Tac-Toe Game (Stark Chess Puzzle) ---
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [playerTurn, setPlayerTurn] = useState<'X' | 'O'>('X');
  const [gameResult, setGameResult] = useState<string | null>(null);

  const checkWinner = (squares: (string | null)[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
      [0, 4, 8], [2, 4, 6]             // Diagonals
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    if (squares.every(s => s !== null)) {
      return 'Draw';
    }
    return null;
  };

  const handleCellClick = (index: number) => {
    if (board[index] || gameResult) return;
    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);

    const win = checkWinner(nextBoard);
    if (win) {
      setGameResult(win === 'Draw' ? "Tied Game" : "You Won!");
      return;
    }

    // Simple AI Computer Turn
    setPlayerTurn('O');
    setTimeout(() => {
      const emptyIndices = nextBoard.reduce<number[]>((acc, cell, idx) => {
        if (cell === null) acc.push(idx);
        return acc;
      }, []);

      if (emptyIndices.length > 0) {
        const randomIndex = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        nextBoard[randomIndex] = 'O';
        setBoard(nextBoard);
        setPlayerTurn('X');

        const aiWin = checkWinner(nextBoard);
        if (aiWin) {
          setGameResult(aiWin === 'Draw' ? "Tied Game" : "AI Won! Focus more.");
        }
      }
    }, 450);
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setPlayerTurn('X');
    setGameResult(null);
  };

  return (
    <div className="flex flex-col h-full bg-inherit p-5 text-inherit select-none overflow-y-auto">

      {/* Standard top bar for simulated app status */}
      <div className="flex items-center justify-between pb-3 border-b border-current/10 mb-4 shrink-0">
        <button
          id="exit-simulated-app"
          onClick={handleExit}
          className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider hover:opacity-50 transition cursor-pointer"
        >
          <ArrowLeft className="w-3" />
          <span>CLOSE APP</span>
        </button>
        <span className="font-mono text-[9px] opacity-50 font-bold uppercase">{appName}</span>
        <span className="font-mono text-[9.5px] opacity-60">
          {Math.floor(sessionSeconds / 60)}m {sessionSeconds % 60}s
        </span>
      </div>

      {/* --- RENDER SIMULATION BODY --- */}
      <div className="flex-1 flex flex-col min-h-0">

        {/* INSTAGRAM, TIKTOK, YOUTUBE */}
        {(appId === 'instagram' || appId === 'tiktok' || appId === 'youtube') && (
          <div className="flex-1 flex flex-col justify-between items-center text-center py-4 space-y-4">
            <div className="space-y-1">
              <CheckCircle2 className="w-8 h-8 mx-auto opacity-70 mb-2 animate-bounce" />
              <h3 className="font-display font-medium text-xs tracking-widest uppercase">FEED SANITIZED</h3>
              <p className="text-[10px] uppercase font-mono opacity-40">Zero noise filter activated</p>
            </div>

            <div className="p-4 border border-current/15 rounded-2xl max-w-[240px] bg-current/[0.01]">
              <p className="text-xs font-sans leading-relaxed text-left opacity-75 space-y-3">
                <span className="block font-bold">● Feed Detox Tip:</span>
                {"Why are you loading this stream? We locked out the colorful dynamic images, notifications circles, and autoplays. This is the feed of life."}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] italic font-serif opacity-50 px-4">
                "An hour of deep reflection beats a lifetime of scrolled impressions."
              </p>
              <button
                id="detox-go-back-btn"
                onClick={handleExit}
                className="px-4 py-2 text-[10.5px] border border-current rounded-xl uppercase tracking-widest font-mono hover:bg-current hover:text-black dark:hover:text-black transition cursor-pointer"
              >
                Go Back to Nature
              </button>
            </div>
          </div>
        )}

        {/* NOTION NOTEPAD */}
        {appId === 'notion' && (
          <div className="flex-1 flex flex-col min-h-0 space-y-4">
            <h3 className="font-display text-[10px] font-bold uppercase tracking-widest text-center opacity-60">
              STARK WORKSPACE PAGES
            </h3>

            {/* Note form */}
            <form onSubmit={handleAddNote} className="space-y-2 border border-current/10 p-3 rounded-xl bg-current/[0.01]">
              <input
                id="note-title-input"
                type="text"
                placeholder="Page Title"
                value={noteTitle}
                onChange={e => setNoteTitle(e.target.value)}
                className="w-full text-xs font-semibold bg-transparent border-b border-current/10 py-1 placeholder:opacity-30"
              />
              <textarea
                id="note-content-input"
                placeholder="Type mindfully..."
                rows={3}
                value={noteContent}
                onChange={e => setNoteContent(e.target.value)}
                className="w-full text-[11px] bg-transparent resize-none placeholder:opacity-30"
              />
              <div className="flex justify-end">
                <button
                  id="save-note-btn"
                  type="submit"
                  className="px-3 py-1 bg-current text-white dark:text-black text-[9.5px] font-mono tracking-wider uppercase rounded-md hover:opacity-85 transition cursor-pointer"
                  style={{ color: 'inherit', backgroundColor: 'transparent', borderColor: 'currentColor', borderWidth: '1px' }}
                >
                  Save Note
                </button>
              </div>
            </form>

            {/* Notes list */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
              {notes.length === 0 ? (
                <p className="text-[10px] font-mono text-center opacity-40 py-8">Your slate is perfectly blank</p>
              ) : (
                notes.map(note => (
                  <div key={note.id} className="p-3 border border-current/20 rounded-xl relative group">
                    <button
                      id={`delete-note-${note.id}`}
                      onClick={() => handleDeleteNote(note.id)}
                      className="absolute right-2.5 top-2.5 opacity-55 hover:opacity-100 hover:text-red-500 transition cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <h4 className="text-xs font-semibold tracking-tight pr-6">{note.title}</h4>
                    <p className="text-[10.5px] opacity-75 mt-1 whitespace-pre-line leading-relaxed">{note.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* CHESS / TICTACTOE PUZZLE */}
        {appId === 'chess' && (
          <div className="flex-1 flex flex-col justify-between items-center py-2">
            <div className="text-center">
              <h3 className="font-display text-[10px] font-bold uppercase tracking-widest opacity-60">STARK PUZZLE</h3>
              <p className="text-[9px] font-mono opacity-40 mt-0.5">Beat the machine, capture focus</p>
            </div>

            {/* Tic-Tac-Toe Board Grid */}
            <div className="grid grid-cols-3 gap-2 w-48 h-48 my-4">
              {board.map((cell, idx) => (
                <button
                  key={idx}
                  id={`board-cell-${idx}`}
                  onClick={() => handleCellClick(idx)}
                  className={`w-14 h-14 border border-current/25 rounded-xl text-xl font-display flex items-center justify-center transition-all cursor-pointer ${
                    !cell ? 'hover:bg-current/10 active:scale-95' : 'bg-current/5'
                  }`}
                >
                  <span className={cell === 'X' ? 'font-bold' : 'opacity-40 font-light'}>
                    {cell}
                  </span>
                </button>
              ))}
            </div>

            {/* Feedback & Reset state */}
            <div className="text-center space-y-2 w-full max-w-[200px]">
              {gameResult ? (
                <div className="space-y-2 animate-fade-in">
                  <p className="text-xs font-mono font-bold tracking-tight uppercase border border-current px-2 py-1 rounded bg-current/5">
                    {gameResult}
                  </p>
                  <button
                    id="reset-puzzle-btn"
                    onClick={resetGame}
                    className="flex items-center justify-center gap-1 mx-auto text-[9px] uppercase font-mono tracking-wider opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Play Again</span>
                  </button>
                </div>
              ) : (
                <p className="text-[9.5px] font-mono opacity-50">
                  {playerTurn === 'X' ? "Your turn (X)" : "AI thinking (O)..."}
                </p>
              )}
            </div>
          </div>
        )}

        {/* CAMERA PREVIEW */}
        {appId === 'camera' && (
          <div className="flex-1 flex flex-col justify-between items-center py-2">

            {/* Viewfinder Frame */}
            <div className={`relative w-full aspect-[4/5] max-h-75 border-2 border-current rounded-2xl overflow-hidden flex flex-col items-center justify-center ${theme === 'dark' ? 'bg-neutral-900' : 'bg-neutral-100'}`}>

              {streamActive ? (
                /* Pure Monochrome visual representation */
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover grayscale contrast-125 select-none"
                />
              ) : (
                <div className="text-center p-4">
                  <Camera className="w-8 h-8 opacity-25 mx-auto mb-2 animate-pulse" />
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-40">Viewfinder</p>
                  {cameraError && <p className="text-[9px] text-red-500/80 mt-2 max-w-[180px] leading-relaxed mx-auto italic">{cameraError}</p>}
                </div>
              )}

              {/* Viewfinder crosshair HUD overlays */}
              <div className="absolute top-3 left-3 font-mono text-[7px] opacity-40">F: 2.8 | ISO 100</div>
              <div className="absolute bottom-3 right-3 font-mono text-[7px] opacity-40">[ REC ]</div>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 border border-dashed border-current rounded-full opacity-30" />
            </div>

            <div className="flex items-center justify-center gap-4 mt-2">
              <button
                id="shutter-btn"
                onClick={() => alert("Simulation Capture: Visual image preserved in your real-world memory bank.")}
                className="w-11 h-11 border-[3px] border-current rounded-full p-0.5 hover:opacity-80 active:scale-90 transition-all cursor-pointer"
              >
                <div className="w-full h-full bg-current rounded-full" />
              </button>
              <span className="text-[8.5px] font-mono opacity-40">Lens Filter: Grayscale</span>
            </div>
          </div>
        )}

        {/* PHONE KEYPAD */}
        {appId === 'phone' && (
          <div className="flex-1 flex flex-col justify-between min-h-0 py-2">
            {dialingState === 'idle' ? (
              <>
                <div className="text-center mb-1">
                  <input
                    type="text"
                    readOnly
                    placeholder="Dial..."
                    value={phoneNumber}
                    className="w-full font-mono text-center text-lg bg-transparent tracking-widest placeholder:opacity-20"
                  />
                </div>

                {/* Keypad */}
                <div className="grid grid-cols-3 gap-x-6 gap-y-2.5 max-w-[180px] mx-auto">
                  {keyButtons.map(key => (
                    <button
                      key={key}
                      id={`dial-${key}`}
                      onClick={() => setPhoneNumber(prev => prev + key)}
                      className="w-9 h-9 border border-current/15 hover:border-current/30 active:bg-current/10 active:scale-95 text-xs font-mono rounded-full flex items-center justify-center transition cursor-pointer"
                    >
                      {key}
                    </button>
                  ))}
                </div>

                {/* Dialer bar */}
                <div className="flex justify-center gap-3">
                  {phoneNumber && (
                    <button
                      id="clear-dialer"
                      onClick={() => setPhoneNumber(prev => prev.slice(0, -1))}
                      className="text-[9px] uppercase font-mono opacity-50 hover:opacity-100 p-2 cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    id="trigger-call-btn"
                    disabled={!phoneNumber}
                    onClick={triggerCall}
                    className="px-5 py-1.5 bg-current text-white dark:text-black rounded-lg text-[10.5px] uppercase font-mono tracking-widest disabled:opacity-30 flex items-center gap-1 hover:opacity-90 transition cursor-pointer"
                    style={{ color: 'inherit', backgroundColor: 'transparent', borderColor: 'currentColor', borderWidth: '1px' }}
                  >
                    <RoleBasedColorPhoneIcon className="w-3" />
                    <span>Call</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col justify-between items-center text-center py-10 animate-pulse">
                <div className="space-y-1">
                  <div className="w-12 h-12 rounded-full border border-current flex items-center justify-center mx-auto mb-3">
                    <Users className="w-5 h-5" />
                  </div>
                  <h4 className="font-mono text-sm tracking-widest text-inherit">{phoneNumber}</h4>
                  <p className="text-[10px] font-mono uppercase tracking-widest opacity-50">
                    {dialingState === 'calling' ? 'CONNECTING DIALER...' : 'CALL IN PROGRESS'}
                  </p>
                </div>

                <button
                  id="terminate-call-btn"
                  onClick={terminateCall}
                  className="px-6 py-2.5 bg-red-600 border border-red-500/20 hover:bg-red-700/80 text-white font-mono text-[9.5px] uppercase tracking-widest rounded-xl transition cursor-pointer"
                >
                  Hang Up Call
                </button>
              </div>
            )}
          </div>
        )}

        {/* MESSAGES MOCKCHAT */}
        {appId === 'messages' && (
          <div className="flex-1 flex flex-col min-h-0 space-y-3">
            <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 min-h-0 text-[10.5px]">
              {messagesLog.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col max-w-[80%] ${
                    msg.sender === 'You' ? 'ml-auto items-end text-right' : 'mr-auto items-start text-left'
                  }`}
                >
                  <span className="text-[7.5px] font-mono opacity-40 mb-0.5">{msg.sender} • {msg.time}</span>
                  <div className={`p-2.5 rounded-2xl ${
                    msg.sender === 'You'
                      ? 'border border-current bg-current/5'
                      : 'bg-current/10 border border-transparent'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Input message form */}
            <form onSubmit={handleSendMessage} className="flex gap-1.5 pt-2 border-t border-current/10">
              <input
                id="msg-text-input"
                type="text"
                placeholder="Type messages..."
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                className="flex-1 text-[11px] bg-transparent border-b border-current/10 px-2 placeholder:opacity-30"
              />
              <button
                id="send-msg-btn"
                type="submit"
                className="p-1.5 opacity-60 hover:opacity-100 transition cursor-pointer"
                title="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}

        {/* BROWSER INTERACTIVE SEARCH */}
        {appId === 'browser' && (
          <div className="flex-1 flex flex-col space-y-4">
            <form onSubmit={performSearch} className="flex gap-2">
              <input
                id="browser-search-input"
                type="text"
                placeholder="Search web queries..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="flex-1 text-xs bg-transparent border-b border-current/20 px-2 placeholder:opacity-30 py-1"
              />
              <button
                id="browser-search-btn"
                type="submit"
                className="p-1 border border-current/10 hover:border-current/50 rounded-lg cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex-1 overflow-y-auto pr-1">
              {searchResult ? (
                <div className="p-3 border border-current/20 rounded-xl space-y-2 text-[11px] animate-fade-in bg-current/[0.01]">
                  <p className="font-mono whitespace-pre-line leading-relaxed">{searchResult}</p>
                  <button
                    id="browser-reset-search"
                    onClick={() => { setSearchResult(null); setSearchQuery(''); }}
                    className="text-[9px] uppercase font-mono opacity-50 hover:opacity-100 cursor-pointer"
                  >
                    Clear Search Page
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center py-10">
                  <Search className="w-6 h-6 opacity-25 mb-2" />
                  <p className="text-[10px] font-mono opacity-40 uppercase tracking-widest">MINIMAL SEARCH</p>
                  <p className="text-[10.5px] opacity-40 max-w-[180px] mt-2 leading-relaxed">
                    Enter any query. This browser is designed to filter dopamine feedback links.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DETOX CENTER GUIDE */}
        {appId === 'detox' && (
          <div className="flex-1 flex flex-col justify-between py-2">
            <div className="space-y-4">
              <h3 className="font-display text-[10px] font-bold uppercase tracking-widest text-center opacity-60">DETOX CENTER</h3>

              <div className="space-y-2 text-[11px] leading-relaxed opacity-75">
                <p>Welcome to your launcher wellness dashboard.</p>
                <p className="font-semibold block mt-3">Daily Tasks:</p>
                <ul className="list-disc list-inside space-y-1 text-[10.5px]">
                  <li>Breathe 4 mins under Focus Timer.</li>
                  <li>Block a minimum of 2 major distractions.</li>
                  <li>Limit notification reviews to twice daily.</li>
                  <li>Check out your daily screentime logs.</li>
                </ul>
              </div>
            </div>

            <div className="space-y-2 pt-4">
              <button
                id="detox-acknowledge"
                onClick={handleExit}
                className="w-full py-2 bg-current text-white dark:text-black font-semibold text-[10px] tracking-widest uppercase rounded-xl hover:opacity-90 active:scale-98 transition-all cursor-pointer"
                style={{ color: 'inherit', backgroundColor: 'transparent', borderColor: 'currentColor', borderWidth: '1px' }}
              >
                I AM PRESENT
              </button>
              <p className="text-[8px] font-mono opacity-45 text-center uppercase tracking-wider">Unplug to recharge your attention reserves.</p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

// Quick helper to comply with named imports rules
const RoleBasedColorPhoneIcon: React.FC<{ className?: string }> = ({ className }) => {
  return <Phone className={className} />;
};
