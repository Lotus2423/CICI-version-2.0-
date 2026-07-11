import React, { useState } from 'react';
import { 
  Cpu, Globe, Terminal, ChevronRight, Play, Check, Sparkles, Music, FileCode, Search, Save, X, Eye
} from 'lucide-react';
import { SkillEngine } from '../brain/SkillEngine';
import { SelfLearningSkill } from '../types';

interface VisionLearnerProps {
  speakText: (text: string) => void;
  addLog: (log: string) => void;
  triggerMemoryRender: () => void;
}

export const VisionLearner: React.FC<VisionLearnerProps> = ({
  speakText,
  addLog,
  triggerMemoryRender
}) => {
  const [visionScenario, setVisionScenario] = useState<'lofi' | 'coding'>('lofi');
  const [visionStep, setVisionStep] = useState<number>(0); 
  const [visionSimLogs, setVisionSimLogs] = useState<string[]>([]);
  const [visionHoverElement, setVisionHoverElement] = useState<string | null>(null);
  const [visionMouseCoords, setVisionMouseCoords] = useState<{ x: number, y: number }>({ x: 120, y: 160 });
  const [visionInputVal, setVisionInputVal] = useState<string>('');
  const [isVisionAnalyzing, setIsVisionAnalyzing] = useState<boolean>(false);
  const [showVisionConfirmCard, setShowVisionConfirmCard] = useState<boolean>(false);
  const [isVisionSkillSaved, setIsVisionSkillSaved] = useState<boolean>(false);

  const startVisionLearning = (scenario: 'lofi' | 'coding') => {
    setVisionScenario(scenario);
    setVisionStep(1);
    setVisionInputVal('');
    setIsVisionSkillSaved(false);
    setShowVisionConfirmCard(false);
    setIsVisionAnalyzing(false);
    
    setVisionSimLogs([
      `[10:15:01] 🎥 Screen Capture active (12.0 FPS)`,
      `[10:15:01] 💻 UI Detector initialized (OpenCV layout model)`,
      `[10:15:02] 👁️ Object Detection active (YOLOv11 Pytorch core)`,
      `[10:15:02] ⌨️ iohook keyboard hook registered successfully`,
      `[10:15:03] 🐭 robotjs mouse tracking interceptor enabled`,
      `[10:15:03] [Vision Layer] Started screen recording session for: "${scenario === 'lofi' ? 'Play Lo-Fi Music' : 'Start Coding Setup'}"`
    ]);

    if (scenario === 'lofi') {
      speakText("Jarvis screen recording activated, Sir. Recording manual walkthrough for Lo-Fi Music Automation. Click the Google Chrome icon on the virtual desktop to begin.");
    } else {
      speakText("Jarvis screen recording activated, Sir. Recording manual walkthrough for Developer Coding Setup. Click the VS Code icon on the virtual desktop to begin.");
    }
  };

  const handleInteractiveClick = (elementName: string, nextStep: number, logsToAdd: string[], feedbackVoice: string) => {
    const timeStr = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const randomX = Math.floor(Math.random() * 180) + 120;
    const randomY = Math.floor(Math.random() * 120) + 140;
    
    setVisionMouseCoords({ x: randomX, y: randomY });
    
    setVisionSimLogs(prev => [
      ...prev,
      `[${timeStr}] 🐭 [iohook: Click] Clicked [${elementName}] at (${randomX}, ${randomY})`,
      `[${timeStr}] 👁️ [YOLOv11] Bounding box focus matched: "${elementName}" (Confidence: ${(Math.random() * 2 + 97).toFixed(1)}%)`,
      ...logsToAdd.map(log => `[${timeStr}] ${log}`)
    ]);

    setVisionStep(nextStep);
    if (feedbackVoice) {
      speakText(feedbackVoice);
    }
  };

  const triggerVisionAnalysis = () => {
    setIsVisionAnalyzing(true);
    speakText("Initiating multimodal analysis. Slicing screen capture frames and uploading behavioral coordinates to Gemini for cognitive synthesis.");
    
    setTimeout(() => {
      setIsVisionAnalyzing(false);
      setShowVisionConfirmCard(true);
      if (visionScenario === 'lofi') {
        speakText("Screen Recording analysis complete, Boss! Gemini has compiled a behavioral report. User is opening YouTube and playing Lo-fi music. Kya main ise Play Lo-fi Music skill ke roop mein save kar doon?");
      } else {
        speakText("Multimodal behavioral capture analyzed, Boss! Gemini reports: User is setting up their local workspace, installing dependencies, and initializing their server. Shall I save this as a workspace setup automation?");
      }
    }, 2400);
  };

  const saveVisionAsSkill = () => {
    const isLofi = visionScenario === 'lofi';
    
    const finalSkill: SelfLearningSkill = {
      id: 'vision_skill_' + Date.now(),
      name: isLofi ? "Play Lo-fi Music" : "Start Coding Setup",
      trigger: isLofi ? ["play lofi", "start study music", "lofi beats"] : ["start coding", "setup workspace", "start project"],
      steps: isLofi ? [
        { type: 'open_app', value: 'Chrome.exe' },
        { type: 'browser_url', value: 'https://youtube.com' },
        { type: 'terminal_cmd', value: 'Search: Lo-fi music' },
        { type: 'wait', value: '3' }
      ] : [
        { type: 'open_app', value: 'VS Code' },
        { type: 'open_folder', value: 'Workspace Project Directory' },
        { type: 'terminal_cmd', value: 'npm install' },
        { type: 'terminal_cmd', value: 'npm run dev' }
      ],
      created: Date.now()
    };
    
    SkillEngine.getInstance().addSkill(finalSkill);
    triggerMemoryRender();
    
    setIsVisionSkillSaved(true);
    setShowVisionConfirmCard(false);
    
    speakText(`Saved. Successfully registered learned skill automation block inside skills database. Speak "${finalSkill.trigger[0]}" anytime to execute, Sir.`);
    addLog(`VISION LEARNER SUCCESS: Saved dynamic skill "${finalSkill.name}" with ${finalSkill.steps.length} layout rules.`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-[500px]">
      {/* Left & Middle Column: Simulated Screen Workspace */}
      <div className="xl:col-span-2 flex flex-col gap-4">
        
        {/* Simulated OS Monitor rim */}
        <div className="bg-slate-950/90 border border-white/10 rounded-2xl p-4 flex flex-col relative overflow-hidden flex-1 shadow-2xl min-h-[460px]">
          
          {/* Glossy glare screen scanline effect */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.02)_50%,rgba(0,0,0,0.15)_50%)] bg-[length:100%_4px] pointer-events-none z-10 opacity-40" />

          {/* Top Header of Simulated Monitor */}
          <div className="flex justify-between items-center bg-slate-900 px-4 py-1.5 rounded-t-xl border-b border-white/5 -mx-4 -mt-4 mb-4 text-[10px] font-mono text-slate-400 select-none z-20">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              <span className="ml-2 font-bold text-slate-300 flex items-center gap-1">
                <Eye className="w-3 h-3 text-cyan-400 animate-pulse" /> CICI AI-OS DESKTOP STREAM
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              {visionStep > 0 && (
                <span className="flex items-center gap-1 text-red-400 font-bold animate-pulse bg-red-950/40 px-2 py-0.5 rounded border border-red-500/20">
                  ● REC 12.0 FPS
                </span>
              )}
              <span className="text-cyan-400">YOLOv11: ONLINE</span>
              <span className="text-slate-500">10:15 AM</span>
            </div>
          </div>

          {/* WORKSPACE AREA */}
          <div className="flex-1 flex flex-col justify-center items-center relative rounded-b-xl overflow-hidden min-h-[380px]">
            
            {/* 0. IDLE STATE: CHOOSE SCENARIO */}
            {visionStep === 0 && (
              <div className="text-center max-w-lg p-6 space-y-6 z-20">
                <div className="w-16 h-16 bg-cyan-500/10 border border-cyan-400/20 rounded-2xl flex items-center justify-center mx-auto text-cyan-400 animate-pulse">
                  <Cpu className="w-8 h-8" />
                </div>
                
                <div>
                  <h3 className="text-lg font-logo text-white font-bold tracking-wide">MULTIMODAL VISION RECORDING CORE</h3>
                  <p className="text-xs text-slate-400 font-body mt-2 leading-relaxed">
                    Experience dynamic screen interaction recording. CICI tracks layout changes, keyboard triggers, and optical text data to construct a robust automation block.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                  {/* Scenario A Card */}
                  <div 
                    onClick={() => startVisionLearning('lofi')}
                    className="p-4 bg-slate-900/60 hover:bg-slate-900/90 border border-white/5 hover:border-cyan-500/30 rounded-2xl cursor-pointer transition-all hover:scale-[1.02] flex flex-col justify-between h-40 group shadow-lg"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-mono text-cyan-400 font-bold tracking-wider">WALKTHROUGH A</span>
                        <Globe className="w-4 h-4 text-cyan-400" />
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-300">Play Lo-Fi Music</h4>
                      <p className="text-[10px] text-slate-400 font-body mt-1.5 leading-normal">Simulate opening Google Chrome, browsing to YouTube, searching "Lo-fi music" and starting play.</p>
                    </div>
                    <div className="text-[9px] font-mono text-cyan-400/70 uppercase tracking-widest mt-2 flex items-center justify-between">
                      <span>Start Training</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>

                  {/* Scenario B Card */}
                  <div 
                    onClick={() => startVisionLearning('coding')}
                    className="p-4 bg-slate-900/60 hover:bg-slate-900/90 border border-white/5 hover:border-cyan-500/30 rounded-2xl cursor-pointer transition-all hover:scale-[1.02] flex flex-col justify-between h-40 group shadow-lg"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-mono text-cyan-400 font-bold tracking-wider">WALKTHROUGH B</span>
                        <Terminal className="w-4 h-4 text-cyan-400" />
                      </div>
                      <h4 className="text-xs font-bold text-white group-hover:text-cyan-300">Start Coding Setup</h4>
                      <p className="text-[10px] text-slate-400 font-body mt-1.5 leading-normal">Simulate opening VS Code editor, syncing folder explorer, and starting development server in Terminal.</p>
                    </div>
                    <div className="text-[9px] font-mono text-cyan-400/70 uppercase tracking-widest mt-2 flex items-center justify-between">
                      <span>Start Training</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ==========================================
                WALKTHROUGH SIMULATOR CORE SCREEN RENDERING
                ========================================== */}
            {visionStep > 0 && !isVisionAnalyzing && !showVisionConfirmCard && !isVisionSkillSaved && (
              <div className="w-full h-full flex flex-col p-4 relative bg-slate-900/30 select-none">
                
                {/* Scenario Instruction Prompt Banner */}
                <div className="bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 px-4 py-2.5 rounded-xl text-xs font-mono mb-4 flex items-center gap-2 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] select-none">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                  <span>
                    {visionScenario === 'lofi' ? (
                      visionStep === 1 ? "Sir, manually double click the Chrome Browser on the desktop to launch it." :
                      visionStep === 2 ? "Now click inside Google Chrome's URL bar at the top to focus and type youtube.com" :
                      visionStep === 3 ? "Click on the main YouTube search input bar." :
                      visionStep === 4 ? "Select and click the first video item to open the music streaming page." :
                      "Lo-Fi Beats are playing! You have completed the sequence. Now let CICI compile the skill!"
                    ) : (
                      visionStep === 1 ? "Sir, double click the VS Code icon on the desktop to open your workspace editor." :
                      visionStep === 2 ? "Click the project workspace directory in VS Code Explorer to synchronize paths." :
                      visionStep === 3 ? "Click the terminal shell prompt at the bottom to trigger 'npm install' dependencies." :
                      visionStep === 4 ? "Click the terminal execution button to trigger 'npm run dev' start command." :
                      "Vite development server is live on Port 3000! Let's trigger cognitive compile."
                    )}
                  </span>
                </div>

                {/* THE VIRTUAL MONITOR AREA */}
                <div className="flex-1 bg-[#0b0c16] rounded-xl border border-white/5 relative flex flex-col overflow-hidden shadow-inner">
                  
                  {/* 1. VIRTUAL DESKTOP BACKGROUND */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#13112b] via-[#05060e] to-[#0d162a] flex flex-col justify-between p-4">
                    
                    {/* desktop grid wallpaper details */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:24px_24px]" />

                    {/* DESKTOP STATE (STEP 1) */}
                    {visionStep === 1 && (
                      <div className="grid grid-cols-1 gap-6 w-24 relative z-20 mt-4">
                        {visionScenario === 'lofi' ? (
                          <div 
                            onMouseEnter={() => setVisionHoverElement('Chrome Icon')}
                            onMouseLeave={() => setVisionHoverElement(null)}
                            onClick={() => handleInteractiveClick(
                              'Chrome Icon',
                              2,
                              [
                                `👁️ [YOLOv11] Object type [AppIcon] Chrome.exe highlighted with 99.2% confidence`,
                                `📝 [EasyOCR] Extracted icon label: "Google Chrome"`,
                                `💻 [UI-State] Launching browser process Chrome.exe in workspace sandbox`
                              ],
                              "Chrome opened, Sir."
                            )}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 cursor-pointer text-center relative group"
                          >
                            <div className="w-12 h-12 bg-slate-900/80 border border-white/10 rounded-xl flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                              <Globe className="w-7 h-7" />
                            </div>
                            <span className="text-[10px] text-slate-300 font-mono tracking-wide font-medium">Chrome</span>
                            
                            {/* YOLO pulsing bounding box overlay */}
                            <div className="absolute -inset-1 border border-cyan-400 rounded-2xl animate-pulse pointer-events-none">
                              <span className="absolute -top-3 left-0 bg-cyan-400 text-slate-950 text-[7px] px-1 font-mono font-black uppercase rounded">YOLOv11: CHROME_ICON (99%)</span>
                            </div>
                          </div>
                        ) : (
                          <div 
                            onMouseEnter={() => setVisionHoverElement('VS Code Icon')}
                            onMouseLeave={() => setVisionHoverElement(null)}
                            onClick={() => handleInteractiveClick(
                              'VS Code Icon',
                              2,
                              [
                                `👁️ [YOLOv11] Object type [AppIcon] VSCode.exe highlighted with 98.9% confidence`,
                                `📝 [EasyOCR] Extracted icon label: "VS Code"`,
                                `💻 [UI-State] Launching IDE process VSCode.exe in workspace sandbox`
                              ],
                              "VS Code opened, Sir."
                            )}
                            className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 cursor-pointer text-center relative group"
                          >
                            <div className="w-12 h-12 bg-slate-900/80 border border-white/10 rounded-xl flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
                              <FileCode className="w-7 h-7" />
                            </div>
                            <span className="text-[10px] text-slate-300 font-mono tracking-wide font-medium">VS Code</span>
                            
                            {/* YOLO pulsing bounding box overlay */}
                            <div className="absolute -inset-1 border border-indigo-400 rounded-2xl animate-pulse pointer-events-none">
                              <span className="absolute -top-3 left-0 bg-indigo-400 text-slate-950 text-[7px] px-1 font-mono font-black uppercase rounded">YOLOv11: VSCODE_ICON (98%)</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* DESKTOP ACCENTS */}
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-xl bg-slate-950/70 border border-white/5 backdrop-blur-md text-[9px] font-mono text-slate-500 pointer-events-none">
                      <span>OS Ingress Node: localhost:3000</span>
                    </div>
                  </div>

                  {/* 2. CHROME BROWSER WINDOW ACTIVE (STEP 2, 3, 4, 5) */}
                  {visionScenario === 'lofi' && visionStep >= 2 && (
                    <div className="absolute inset-2 bg-[#0d0e15] border border-white/10 rounded-xl flex flex-col z-30 shadow-2xl overflow-hidden animate-fade-in">
                      {/* Window Top chrome */}
                      <div className="bg-[#181926] px-4 py-2 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-1.5 mr-4">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                        </div>
                        
                        {/* URL Bar */}
                        <div className="flex-1 max-w-xl relative">
                          <div 
                            onMouseEnter={() => setVisionHoverElement('Chrome URL Bar')}
                            onMouseLeave={() => setVisionHoverElement(null)}
                            onClick={() => {
                              if (visionStep === 2) {
                                handleInteractiveClick(
                                  'Chrome URL Bar',
                                  3,
                                  [
                                    `⌨️ [iohook] Keyboard input sequence typed: "youtube.com" + ENTER`,
                                    `👁️ [YOLOv11] Match: URL_BAR (Conf: 97.4%)`,
                                    `📝 [EasyOCR] Extracted URL: "youtube.com"`,
                                    `📡 [Network] Initiating secure lookup for youtube.com...`,
                                    `🌐 [Browser] Navigated successfully to: https://youtube.com`
                                  ],
                                  "YouTube navigation compiled successfully."
                                );
                              }
                            }}
                            className={`w-full bg-[#0b0c11] border border-white/10 px-3 py-1 rounded-lg text-[10px] font-mono flex items-center gap-2 cursor-pointer relative ${
                              visionStep === 2 ? 'ring-2 ring-cyan-500/50' : ''
                            }`}
                          >
                            <Globe className="w-3.5 h-3.5 text-slate-500" />
                            <span className={visionStep === 2 ? 'text-slate-500' : 'text-cyan-400 font-bold'}>
                              {visionStep === 2 ? "Type address or search here..." : "https://youtube.com"}
                            </span>

                            {visionStep === 2 && (
                              <div className="absolute -inset-1 border border-cyan-400 rounded-lg pointer-events-none">
                                <span className="absolute -top-4 right-0 bg-cyan-400 text-slate-950 text-[6px] px-1 font-mono font-black rounded uppercase">YOLO: INPUT_URL (97%)</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="w-12" />
                      </div>

                      {/* Web Content Render Area */}
                      <div className="flex-1 bg-[#07080d] p-4 flex flex-col relative">
                        
                        {/* 2.A youtube home loaded (STEP 3) */}
                        {visionStep === 3 && (
                          <div className="flex-1 flex flex-col gap-6 animate-fade-in justify-center max-w-md mx-auto w-full">
                            <div className="flex items-center gap-2 justify-center">
                              <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-xs">YT</div>
                              <span className="font-logo font-black tracking-widest text-white text-sm">YouTube Core</span>
                            </div>

                            <div 
                              onMouseEnter={() => setVisionHoverElement('YouTube Search Box')}
                              onMouseLeave={() => setVisionHoverElement(null)}
                              onClick={() => handleInteractiveClick(
                                'YouTube Search Box',
                                4,
                                [
                                  `⌨️ [iohook] Keyboard typed: "Lo-fi music" + ENTER`,
                                  `👁️ [YOLOv11] Bounding box focus: SEARCH_INPUT (Conf: 95.8%)`,
                                  `📝 [EasyOCR] Detected static placeholder "Search" in field`,
                                  `📡 [Network] Fetching YouTube index results for 'Lo-fi music' query...`
                                ],
                                "YouTube search queried."
                              )}
                              className="relative border border-white/15 hover:border-cyan-500/40 bg-slate-900/50 p-2.5 rounded-xl cursor-pointer flex items-center justify-between text-slate-500 text-[10px] font-mono ring-2 ring-cyan-400/20"
                            >
                              <span>Click to search "Lo-fi music"...</span>
                              <Search className="w-3.5 h-3.5 text-slate-400" />

                              <div className="absolute -inset-1 border border-cyan-400 rounded-xl pointer-events-none">
                                <span className="absolute -top-4 left-2 bg-cyan-400 text-slate-950 text-[6px] px-1 font-mono font-black rounded uppercase">YOLOv11: SEARCH_INPUT (95%)</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2.B youtube search results loaded (STEP 4) */}
                        {visionStep === 4 && (
                          <div className="flex-1 flex flex-col gap-3 animate-fade-in justify-center max-w-lg mx-auto w-full">
                            <h4 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">YouTube Video Index results:</h4>
                            
                            <div className="space-y-2">
                              {/* First Video Option (Simulated target) */}
                              <div 
                                onMouseEnter={() => setVisionHoverElement('YouTube Video Item #1')}
                                        onMouseLeave={() => setVisionHoverElement(null)}
                                onClick={() => handleInteractiveClick(
                                  'YouTube Video Item #1',
                                  5,
                                  [
                                    `👁️ [YOLOv11] Identified click element: [TargetVideoItem]`,
                                    `📝 [EasyOCR] Title parsed: "Lo-Fi Chill Study Beats - 24/7 Live Stream"`,
                                    `💻 [UI-State] Navigated player state. Buffered 4096kb audio chunk.`
                                  ],
                                  "Lo-fi music streaming stream online."
                                )}
                                className="relative p-3 bg-slate-900/70 hover:bg-slate-900 border border-white/5 hover:border-cyan-500/40 rounded-xl cursor-pointer transition-colors flex gap-3 group"
                              >
                                <div className="w-16 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-red-500 border border-white/5">
                                  <Play className="w-4 h-4 fill-red-500" />
                                </div>
                                <div className="flex-1">
                                  <h5 className="text-[10px] text-white font-bold group-hover:text-cyan-300 transition-colors">Lo-Fi Chill Study Beats - 24/7 Live Stream</h5>
                                  <p className="text-[8px] text-slate-500 mt-0.5">Lofi Records • 84K watching live</p>
                                </div>

                                <div className="absolute -inset-1 border border-cyan-400 rounded-xl pointer-events-none">
                                  <span className="absolute -top-3.5 right-2 bg-cyan-400 text-slate-950 text-[5px] px-1 font-mono font-black rounded uppercase">YOLO: CLICK_TARGET (98%)</span>
                                </div>
                              </div>

                              {/* Dummy Video 2 */}
                              <div className="p-3 bg-slate-900/30 border border-white/5 rounded-xl opacity-40 flex gap-3 pointer-events-none">
                                <div className="w-16 h-10 bg-slate-800 rounded-lg flex items-center justify-center text-slate-500">
                                  <Play className="w-4 h-4" />
                                </div>
                                <div className="flex-1">
                                  <h5 className="text-[10px] text-slate-400 font-bold">Programming Chill Synthwave Waves</h5>
                                  <p className="text-[8px] text-slate-600 mt-0.5">CodeBeats • 12K views</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 2.C youtube video playing (STEP 5) */}
                        {visionStep === 5 && (
                          <div className="flex-1 flex flex-col justify-center items-center gap-4 animate-fade-in max-w-xs mx-auto text-center">
                            <div className="w-14 h-14 bg-pink-500/10 border border-pink-400/20 rounded-full flex items-center justify-center text-pink-400 animate-pulse shadow-[0_0_20px_rgba(236,72,153,0.15)]">
                              <Music className="w-6 h-6 animate-bounce" />
                            </div>
                            
                            <div>
                              <h4 className="text-xs font-bold text-white">Lo-Fi Study Beats Playing...</h4>
                              <p className="text-[9px] font-mono text-cyan-400 mt-1">STREAM SYNCHRONIZED LIVE</p>
                            </div>

                            {/* Equalizer lines */}
                            <div className="flex items-end justify-center gap-1 h-8 pt-2">
                              {[1, 2, 3, 4, 3, 2, 1].map((delay, idx) => (
                                <div 
                                  key={idx} 
                                  className="w-1 bg-gradient-to-t from-cyan-400 to-pink-500 rounded-full animate-pulse"
                                  style={{ 
                                    height: `${(idx % 3) * 30 + 30}%`,
                                    animationDelay: `${delay * 0.1}s`
                                  }}
                                />
                              ))}
                            </div>

                            <button
                              onClick={triggerVisionAnalysis}
                              className="mt-2 w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-logo font-black rounded-xl text-[10px] uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(34,211,238,0.2)] cursor-pointer"
                            >
                              ⚡ Analyze Walkthrough (Task Understanding)
                            </button>
                          </div>
                        )}

                      </div>
                    </div>
                  )}

                  {/* 3. VS CODE WINDOW ACTIVE (STEP 2, 3, 4, 5 - SCENARIO B) */}
                  {visionScenario === 'coding' && visionStep >= 2 && (
                    <div className="absolute inset-2 bg-[#1e1e24] border border-white/10 rounded-xl flex flex-col z-30 shadow-2xl overflow-hidden animate-fade-in font-sans text-xs">
                      {/* Title bar */}
                      <div className="bg-[#18181c] px-4 py-2 border-b border-white/5 flex justify-between items-center text-[10px] font-mono text-slate-400">
                        <div className="flex items-center gap-1.5 mr-4">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                        </div>
                        <span>server.ts - Workspace Project - VS Code</span>
                        <div className="w-12" />
                      </div>

                      <div className="flex-1 flex overflow-hidden">
                        {/* Sidebar Explorer */}
                        <div className="w-28 bg-[#18181c] border-r border-white/5 p-2 flex flex-col gap-2 font-mono text-[9px] text-slate-400">
                          <span className="font-bold text-slate-300 tracking-wider">EXPLORER</span>
                          
                          <div 
                            onMouseEnter={() => setVisionHoverElement('VS Code Explorer')}
                            onMouseLeave={() => setVisionHoverElement(null)}
                            onClick={() => {
                              if (visionStep === 2) {
                                handleInteractiveClick(
                                  'VS Code Explorer',
                                  3,
                                  [
                                    `👁️ [YOLOv11] Focused element: EXPLORER_FOLDER (Conf: 97%)`,
                                    `📝 [EasyOCR] Extracted file directory tree matches project root`,
                                    `💻 [UI-State] Directory fully mounted inside VS Code workspace schema`
                                  ],
                                  "Project explorer synchronized."
                                );
                              }
                            }}
                            className={`p-1.5 rounded bg-slate-800/20 border border-white/5 cursor-pointer relative ${
                              visionStep === 2 ? 'ring-2 ring-cyan-500/50 bg-slate-800' : ''
                            }`}
                          >
                            <span className="text-cyan-400">📂 project-root</span>
                            <div className="pl-2 mt-1 space-y-0.5 text-slate-500 text-[8px]">
                              <div>package.json</div>
                              <div>server.ts</div>
                              <div>src/App.tsx</div>
                            </div>

                            {visionStep === 2 && (
                              <div className="absolute -inset-1 border border-cyan-400 rounded pointer-events-none">
                                <span className="absolute -top-3.5 left-0 bg-cyan-400 text-slate-950 text-[5px] px-1 font-mono font-black rounded uppercase">YOLO: SIDEBAR (97%)</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Editor & Terminal Panel right side */}
                        <div className="flex-1 flex flex-col bg-[#1e1e24] overflow-hidden">
                          {/* Mock Code window */}
                          <div className="flex-1 p-3 font-mono text-[9px] text-indigo-300 overflow-y-auto space-y-1 bg-[#15151a]">
                            <div className="text-slate-600">// CICI Simulated Automation Server</div>
                            <div><span className="text-pink-400">import</span> express <span className="text-pink-400">from</span> <span className="text-emerald-400">"express"</span>;</div>
                            <div><span className="text-pink-400">const</span> app = express();</div>
                            <div><span className="text-pink-400">const</span> PORT = 3000;</div>
                            <div className="text-slate-600">// Ready to launch on Port 3000</div>
                          </div>

                          {/* Terminal panel */}
                          <div className="h-32 border-t border-white/5 bg-[#121215] p-2 flex flex-col font-mono text-[9px]">
                            <div className="flex justify-between text-slate-500 border-b border-white/5 pb-1 mb-1">
                              <span>TERMINAL (bash)</span>
                              <span className="text-emerald-400">ONLINE</span>
                            </div>

                            <div className="flex-1 flex flex-col justify-end text-slate-300">
                              {visionStep === 3 && (
                                <div 
                                  onMouseEnter={() => setVisionHoverElement('Terminal Panel')}
                                  onMouseLeave={() => setVisionHoverElement(null)}
                                  onClick={() => handleInteractiveClick(
                                    'Terminal Panel',
                                    4,
                                    [
                                      `⌨️ [iohook] Typed keypress: "npm install" + ENTER`,
                                      `👁️ [YOLOv11] Element: BASH_TERMINAL (Conf: 96%)`,
                                      `📦 [npm] Downloading package registry buffers...`,
                                      `📦 [npm] Extracted 412 node_modules dependencies successfully`
                                    ],
                                    "npm packages synchronized. Run dev server next."
                                  )}
                                  className="p-2 border border-cyan-400 rounded bg-[#1e1e24] cursor-pointer relative"
                                >
                                  <span className="text-cyan-400 animate-pulse">&gt; Click here to trigger "npm install"...</span>
                                  
                                  <div className="absolute -inset-1 border border-cyan-400 rounded pointer-events-none">
                                    <span className="absolute -top-3.5 left-2 bg-cyan-400 text-slate-950 text-[5px] px-1 font-mono font-black rounded uppercase">YOLO: TERM_PROMPT (96%)</span>
                                  </div>
                                </div>
                              )}

                              {visionStep === 4 && (
                                <div 
                                  onMouseEnter={() => setVisionHoverElement('Terminal command npm run dev')}
                                  onMouseLeave={() => setVisionHoverElement(null)}
                                  onClick={() => handleInteractiveClick(
                                    'Terminal command npm run dev',
                                    5,
                                    [
                                      `⌨️ [iohook] Typed keypress: "npm run dev" + ENTER`,
                                      `⚡ [Vite] Server started on http://0.0.0.0:3000`,
                                      `💻 [UI-State] Development server container active!`
                                    ],
                                    "Local dev server online."
                                  )}
                                  className="p-2 border border-cyan-400 rounded bg-[#1e1e24] cursor-pointer relative"
                                >
                                  <span className="text-cyan-400 animate-pulse">&gt; Click here to trigger "npm run dev"...</span>
                                  
                                  <div className="absolute -inset-1 border border-cyan-400 rounded pointer-events-none">
                                    <span className="absolute -top-3.5 left-2 bg-cyan-400 text-slate-950 text-[5px] px-1 font-mono font-black rounded uppercase">YOLO: TERM_RUN (98%)</span>
                                  </div>
                                </div>
                              )}

                              {visionStep === 5 && (
                                <div className="p-1 space-y-1 select-none">
                                  <div className="text-emerald-400 font-bold">&gt; npm run dev</div>
                                  <div className="text-slate-400">vite v5.0.0 dev server running at:</div>
                                  <div className="text-cyan-400 font-bold">Local: http://localhost:3000</div>
                                  
                                  <button
                                    onClick={triggerVisionAnalysis}
                                    className="mt-2 w-full py-2 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-slate-950 font-logo font-black rounded-lg text-[9px] uppercase tracking-wider transition-all shadow-lg cursor-pointer"
                                  >
                                    ⚡ Analyze Walkthrough (Task Understanding)
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            )}

            {/* 4. ANALYSIS STAGE (isVisionAnalyzing === TRUE) */}
            {isVisionAnalyzing && (
              <div className="text-center p-6 space-y-4 z-20 animate-fade-in relative w-full h-full flex flex-col justify-center items-center bg-slate-950/80">
                <div className="absolute left-0 w-full h-1 bg-cyan-400/80 shadow-[0_0_20px_#22d3ee] animate-bounce z-30" />
                <div className="w-16 h-16 bg-cyan-500/10 border border-cyan-400/40 rounded-full flex items-center justify-center text-cyan-400 animate-spin">
                  <Cpu className="w-8 h-8" />
                </div>
                <div className="max-w-xs space-y-2">
                  <h4 className="text-sm font-logo font-bold text-white tracking-widest uppercase">COGNITIVE COGNITION</h4>
                  <p className="text-[10px] text-slate-400 font-mono">Gemini is stitching captured video frames, character layouts, and keyboard keystrokes into structured macro nodes...</p>
                </div>
              </div>
            )}

            {/* 5. CONFIRMATION OVERLAY CARD (showVisionConfirmCard === TRUE) */}
            {showVisionConfirmCard && (
              <div className="inset-0 absolute bg-slate-950/95 p-6 flex flex-col justify-between z-40 animate-pulse border-2 border-cyan-400/40 rounded-b-xl">
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
                      <h4 className="text-xs font-logo font-black text-cyan-400 tracking-wider">GEMINI AUTOMATION SYNTHESIS</h4>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500 bg-white/5 px-2 py-0.5 rounded">Model: Gemini 2.5 Flash</span>
                  </div>

                  <div className="space-y-3 bg-slate-900/60 p-4 border border-white/5 rounded-2xl">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Behavioral Interpretation:</div>
                    <p className="text-xs text-white font-body italic leading-relaxed">
                      {visionScenario === 'lofi' 
                        ? "User is opening YouTube and playing Lo-fi music." 
                        : "User is setting up their local workspace, installing required npm dependencies, and initializing their development server."
                      }
                    </p>
                    
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 border-t border-white/5 pt-2.5 mt-2.5">CICI Question Trigger:</div>
                    <p className="text-xs text-amber-300 font-bold font-logo leading-relaxed">
                      {visionScenario === 'lofi'
                        ? "“क्या मैं इसे 'Play Lo-fi Music' skill के रूप में save कर डूँ?”"
                        : "“क्या मैं इसे 'Start Coding Setup' skill के रूप में save कर डूँ?”"
                      }
                    </p>
                  </div>

                  {/* skills.json code block */}
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">Generated skills.json block:</span>
                    <pre className="bg-black/50 border border-white/10 rounded-xl p-3 font-mono text-[9px] text-emerald-400 overflow-x-auto leading-relaxed h-32 select-text">
                      {visionScenario === 'lofi' ? (
`{
  "name": "Play Lo-fi Music",
  "trigger": [
    "play lofi",
    "start study music"
  ],
  "steps": [
    { "action": "open_browser" },
    { "action": "go_to", "url": "https://youtube.com" },
    { "action": "search", "value": "Lo-fi music" },
    { "action": "click", "target": "First Video" }
  ]
}`
                      ) : (
`{
  "name": "Start Coding Setup",
  "trigger": [
    "start coding",
    "setup workspace"
  ],
  "steps": [
    { "action": "open_vscode" },
    { "action": "open_project" },
    { "action": "open_terminal" },
    { "action": "npm_install" },
    { "action": "run_dev" }
  ]
}`
                      )}
                    </pre>
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-3 border-t border-white/10">
                  <button
                    onClick={() => {
                      setVisionStep(0);
                      setShowVisionConfirmCard(false);
                      speakText("Cognitive capture cancelled, Boss.");
                    }}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 rounded-lg text-[10px] font-mono tracking-wider uppercase cursor-pointer"
                  >
                    Discard Walkthrough
                  </button>
                  <button
                    onClick={saveVisionAsSkill}
                    className="px-5 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-logo font-bold rounded-lg text-[10px] uppercase tracking-wider shadow-[0_0_15px_rgba(34,211,238,0.3)] cursor-pointer"
                  >
                    Save Dynamic Skill 💾
                  </button>
                </div>
              </div>
            )}

            {/* 6. COMPLETED SCREEN REGISTERED */}
            {isVisionSkillSaved && (
              <div className="text-center p-6 space-y-6 z-20 animate-fade-in max-w-sm">
                <div className="w-14 h-14 bg-emerald-500/10 border-2 border-emerald-400 rounded-full flex items-center justify-center text-emerald-400 mx-auto">
                  <Check className="w-8 h-8" />
                </div>

                <div>
                  <h4 className="text-base font-logo text-emerald-400 font-bold uppercase">AUTOMATION SKILL SAVED SUCCESSFULLY</h4>
                  <p className="text-xs text-slate-400 font-body mt-2 leading-relaxed">
                    CICI has compiled the visual tracking log and saved it as a permanent skill shortcut inside your memory database!
                  </p>
                </div>

                <div className="p-3 bg-slate-900/60 border border-emerald-500/10 rounded-2xl font-mono text-[10px] text-left">
                  <span className="text-slate-500 font-bold block uppercase mb-1">TRIGGER DIRECTIVES:</span>
                  <div className="space-y-1 text-slate-200">
                    {visionScenario === 'lofi' ? (
                      <>
                        <div>✓ "play lofi"</div>
                        <div>✓ "start study music"</div>
                      </>
                    ) : (
                      <>
                        <div>✓ "start coding"</div>
                        <div>✓ "setup workspace"</div>
                      </>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setVisionStep(0);
                    setIsVisionSkillSaved(false);
                  }}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-[10px] font-mono uppercase tracking-widest cursor-pointer transition-colors"
                >
                  ➕ Reset Vision Learner Sandbox
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Sub Info Area */}
        <div className="frosted-panel p-4 rounded-2xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="bg-slate-950/40 p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 block uppercase">FPS SENSOR</span>
            <span className="text-xs font-bold text-white font-mono mt-0.5">{visionStep > 0 ? "12.0 Hz" : "0.0 Hz"}</span>
          </div>
          <div className="bg-slate-950/40 p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 block uppercase">LAYOUT DETECTOR</span>
            <span className="text-xs font-bold text-cyan-400 font-mono mt-0.5">OpenCV Active</span>
          </div>
          <div className="bg-slate-950/40 p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 block uppercase">OCR ENGINE</span>
            <span className="text-xs font-bold text-indigo-400 font-mono mt-0.5">Tesseract v5</span>
          </div>
          <div className="bg-slate-950/40 p-2.5 rounded-xl border border-white/5">
            <span className="text-[10px] font-mono text-slate-500 block uppercase">AI ENGINE</span>
            <span className="text-xs font-bold text-pink-400 font-mono mt-0.5">Gemini 2.5 Core</span>
          </div>
        </div>

      </div>

      {/* Right Column: Diagnostics Realtime Stream logs */}
      <div className="frosted-panel p-6 rounded-2xl flex flex-col h-[520px] select-none">
        <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-xs font-logo text-white font-bold tracking-widest uppercase">VISION DIAGNOSTICS</h3>
            <p className="text-[9px] text-slate-500 font-body">Hardware & OCR capture stream</p>
          </div>
          <button 
            onClick={() => setVisionSimLogs([])}
            className="text-[9px] text-slate-500 hover:text-white font-mono uppercase bg-white/5 px-2 py-0.5 rounded"
          >
            Clear logs
          </button>
        </div>

        {/* Hardware Gauges */}
        <div className="space-y-2.5 mb-4 text-[9px] font-mono text-slate-400 bg-black/40 p-3 rounded-xl border border-white/5 leading-relaxed">
          <div className="flex justify-between">
            <span>Mouse Capture:</span>
            <span className="text-cyan-400 font-bold">robotjs (Active)</span>
          </div>
          <div className="flex justify-between">
            <span>Keyboard Hook:</span>
            <span className="text-cyan-400 font-bold">iohook (Active)</span>
          </div>
          <div className="flex justify-between">
            <span>Object Detector:</span>
            <span className="text-indigo-400 font-bold">YOLOv11 PyTorch</span>
          </div>
          <div className="flex justify-between border-t border-white/5 pt-2 mt-2">
            <span>Active hover element:</span>
            <span className="text-amber-400 font-bold truncate max-w-[120px]">{visionHoverElement || 'NULL_BUFFER'}</span>
          </div>
          <div className="flex justify-between">
            <span>Mouse coordinates:</span>
            <span className="text-white">X: {visionMouseCoords.x} | Y: {visionMouseCoords.y}</span>
          </div>
        </div>

        {/* Logs console */}
        <div className="flex-1 bg-black/60 border border-white/5 rounded-xl p-4 font-mono text-[9px] text-emerald-400 overflow-y-auto space-y-1.5 select-text">
          {visionSimLogs.length === 0 ? (
            <div className="text-slate-500 italic text-center py-24 leading-normal">
              Awaiting capture feed.<br />Start a walkthrough scenario to stream frames.
            </div>
          ) : (
            visionSimLogs.map((log, i) => (
              <div key={i} className="flex gap-1.5 leading-normal">
                <span className="text-emerald-500 shrink-0">&gt;</span>
                <span className={log.includes('iohook') ? 'text-amber-300' : log.includes('YOLO') ? 'text-cyan-300' : log.includes('Network') ? 'text-blue-300' : 'text-slate-300'}>
                  {log}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
