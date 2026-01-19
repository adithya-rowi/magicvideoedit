import { useState, useEffect } from "react";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { Play, Pause, RotateCcw, Save, Type, Wand2, Film, SplitSquareHorizontal, Layers, Mic } from "lucide-react";
import { useLocation } from "wouter";

export default function Edit() {
  const [_, setLocation] = useLocation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("Realistic");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [viewMode, setViewMode] = useState<"original" | "edited" | "split">("original");
  
  // Subtitle states
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState("English");

  const styles = ["Realistic", "Pixar/Cartoon", "Anime", "Watercolor", "Fantasy"];

  const handleGenerate = () => {
    setIsProcessing(true);
    let p = 0;
    const interval = setInterval(() => {
      p += 5;
      setProgress(p);
      if (p >= 100) {
        clearInterval(interval);
        setIsProcessing(false);
        setProgress(0);
        setViewMode("edited");
      }
    }, 100);
  };

  return (
    <ClassicWindow 
      title="MagicEdit - Untitled Project" 
      menu={
        <div className="flex gap-1">
          <button className="win-btn flex items-center gap-1" onClick={() => setLocation('/export')}>
            <Save className="w-3 h-3" /> Save
          </button>
          <div className="w-[1px] bg-gray-400 mx-1 h-full block"></div>
          <button className="win-btn" title="Undo"><RotateCcw className="w-3 h-3" /></button>
          <div className="w-[1px] bg-gray-400 mx-1 h-full block"></div>
          <div className="flex items-center gap-2 px-2 text-xs font-mono border-[inset] border-gray-400 bg-white">
            <span>Video: 1920x1080</span>
          </div>
        </div>
      }
    >
      <div className="flex h-full p-2 gap-2 bg-gray-200">
        
        {/* Left Column: Viewport */}
        <div className="flex-1 flex flex-col gap-2 min-w-[300px]">
          {/* Toolbar for Player */}
          <div className="flex gap-2">
            <button 
               className={`win-btn text-xs flex items-center gap-1 ${viewMode === 'original' ? 'font-bold bg-white border-[inset]' : ''}`}
               onClick={() => setViewMode('original')}
            >
              Original
            </button>
            <button 
               className={`win-btn text-xs flex items-center gap-1 ${viewMode === 'edited' ? 'font-bold bg-white border-[inset]' : ''}`}
               onClick={() => setViewMode('edited')}
            >
               <Wand2 className="w-3 h-3" /> AI Result
            </button>
            <button 
               className={`win-btn text-xs flex items-center gap-1 ${viewMode === 'split' ? 'font-bold bg-white border-[inset]' : ''}`}
               onClick={() => setViewMode('split')}
            >
               <SplitSquareHorizontal className="w-3 h-3" /> Split View
            </button>
          </div>

          <div className="bg-black border-2 border-[inset] border-gray-500 flex-1 relative flex items-center justify-center group overflow-hidden">
            {/* Video Placeholder */}
            <div className="text-gray-500 flex flex-col items-center select-none">
               <Film className="w-16 h-16 opacity-20 mb-2" />
               <span className="font-mono text-xs opacity-50 uppercase tracking-widest">
                 {viewMode === 'original' ? "Source Video Feed" : viewMode === 'edited' ? "AI Generated Output" : "Split Preview Mode"}
               </span>
            </div>
            
            {/* Fake Video Overlay */}
            <div className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${viewMode === 'edited' ? 'bg-indigo-900/20 mix-blend-overlay' : ''}`}></div>
            
            {/* Split Line */}
            {viewMode === 'split' && (
              <div className="absolute inset-y-0 left-1/2 w-0.5 bg-white cursor-ew-resize z-10 shadow-[0_0_10px_rgba(0,0,0,0.5)]"></div>
            )}

            {/* Subtitles Overlay */}
            {subtitlesEnabled && (
              <div className="absolute bottom-12 left-0 right-0 text-center px-8">
                 <span className="bg-black/50 text-white px-2 py-1 font-sans text-sm border-2 border-black">
                   [Auto-Generated Subtitles Place Here]
                 </span>
              </div>
            )}
            
            {/* Controls Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gray-200 border-t border-white p-1 flex items-center gap-2 select-none">
               <button 
                className="win-btn w-6 h-6 flex items-center justify-center p-0"
                onClick={() => setIsPlaying(!isPlaying)}
               >
                 {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
               </button>
               {/* Scrubber */}
               <div className="flex-1 h-4 bg-white border border-gray-600 relative box-border mx-1 shadow-[inset_1px_1px_0_#808080]">
                  <div className="absolute top-0 bottom-0 left-0 w-1/3 bg-[#000080]"></div>
               </div>
               <span className="font-mono text-xs border border-gray-400 px-1 bg-white">00:04:12</span>
            </div>
          </div>
        </div>

        {/* Right Column: Controls */}
        <div className="w-80 flex flex-col gap-2">
          
          {/* Prompt Section */}
          <div className="bg-gray-100 border border-white p-1 shadow-[1px_1px_0_#000,inset_1px_1px_0_#fff]">
            <div className="bg-[#000080] text-white px-2 py-1 font-bold text-sm mb-2 flex items-center gap-2 select-none">
              <Layers className="w-3 h-3" /> Background Generator
            </div>
            
            <div className="p-2 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold block">Description Prompt:</label>
                <textarea 
                  className="win-input w-full h-20 resize-none text-sm font-mono border-2 border-[inset] border-gray-400"
                  placeholder="Describe the background you want... e.g., 'red ants working together to carry a fallen apple in a sunny garden'"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                ></textarea>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold block">Visual Style:</label>
                <div className="grid grid-cols-2 gap-1 bg-white border border-[inset] border-gray-400 p-1 h-24 overflow-y-auto">
                  {styles.map(style => (
                    <button 
                      key={style}
                      className={`text-left text-xs px-1 py-0.5 hover:bg-[#000080] hover:text-white ${selectedStyle === style ? 'bg-[#000080] text-white' : ''}`}
                      onClick={() => setSelectedStyle(style)}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>

              <button 
                className="win-btn w-full py-2 font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                onClick={handleGenerate}
                disabled={isProcessing}
              >
                {isProcessing ? "Rendering..." : "Generate Frame"}
              </button>

              {isProcessing && (
                <div className="w-full h-5 bg-white border border-gray-600 p-[1px] relative">
                  <div className="h-full bg-[#000080] absolute top-0 left-0 transition-all duration-100" style={{width: `${progress}%`}}></div>
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white mix-blend-difference font-mono">
                    {progress}%
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Subtitles Section */}
          <div className="bg-gray-100 border border-white p-1 shadow-[1px_1px_0_#000,inset_1px_1px_0_#fff]">
            <div className="bg-[#808080] text-white px-2 py-1 font-bold text-sm mb-2 flex items-center gap-2 select-none">
              <Type className="w-3 h-3" /> Subtitle Processor
            </div>
            
            <div className="p-2 space-y-2">
               <label className="flex items-center gap-2 select-none cursor-pointer">
                 <input 
                   type="checkbox" 
                   className="accent-[#000080]" 
                   checked={subtitlesEnabled}
                   onChange={(e) => setSubtitlesEnabled(e.target.checked)}
                 />
                 <span className="text-sm font-bold">Enable Auto-Captions</span>
               </label>

               <div className={`space-y-2 ${!subtitlesEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
                 <div className="grid grid-cols-[60px_1fr] items-center gap-2">
                   <label className="text-xs text-right">Source:</label>
                   <select className="win-input text-xs border border-gray-400 h-6 py-0">
                     <option>Detected Audio</option>
                     <option>Upload Script...</option>
                   </select>

                   <label className="text-xs text-right">Lang:</label>
                   <select 
                      className="win-input text-xs border border-gray-400 h-6 py-0"
                      value={subtitleLang}
                      onChange={(e) => setSubtitleLang(e.target.value)}
                   >
                     <option>English</option>
                     <option>Indonesian</option>
                     <option>Spanish</option>
                     <option>Japanese</option>
                   </select>

                   <label className="text-xs text-right">Font:</label>
                   <select className="win-input text-xs border border-gray-400 h-6 py-0">
                     <option>Arial</option>
                     <option>Courier New</option>
                     <option>Comic Sans MS</option>
                   </select>
                 </div>
               </div>
            </div>
          </div>

        </div>
      </div>
    </ClassicWindow>
  );
}
