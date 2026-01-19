import { useState, useEffect, useRef } from "react";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { Play, Pause, RotateCcw, Save, Type, Wand2, Film, SplitSquareHorizontal, Layers, Loader2, AlertCircle } from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Video, VideoStatus } from "@shared/schema";

const statusMessages: Record<VideoStatus, string> = {
  uploaded: "Ready to process",
  processing: "Starting processing...",
  removing_bg: "Removing background...",
  generating_bg: "Generating AI background...",
  compositing: "Compositing video...",
  completed: "Processing complete!",
  failed: "Processing failed",
};

export default function Edit() {
  const [_, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const videoId = params.get("id");
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("Realistic");
  const [viewMode, setViewMode] = useState<"original" | "edited" | "split">("original");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Subtitle states
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState("English");

  const styles = ["Realistic", "Pixar/Cartoon", "Anime", "Watercolor", "Fantasy"];

  // Fetch video data
  const { data: video, isLoading, error } = useQuery<Video>({
    queryKey: ["/api/videos", videoId],
    enabled: !!videoId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && ["processing", "removing_bg", "generating_bg", "compositing"].includes(data.status)) {
        return 1000; // Poll every second during processing
      }
      return false;
    },
  });

  // Update video settings mutation
  const updateMutation = useMutation({
    mutationFn: async (updates: { aiPrompt?: string; aiStyle?: string; subtitlesEnabled?: string; subtitleLang?: string }) => {
      const response = await fetch(`/api/videos/${videoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update video");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/videos", videoId] });
    },
  });

  // Start processing mutation
  const processMutation = useMutation({
    mutationFn: async () => {
      // First save the prompt and style
      await updateMutation.mutateAsync({ aiPrompt: prompt, aiStyle: selectedStyle });

      const response = await fetch(`/api/videos/${videoId}/process`, {
        method: "POST",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to start processing");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/videos", videoId] });
    },
  });

  // Sync local state with video data
  useEffect(() => {
    if (video) {
      if (video.aiPrompt) setPrompt(video.aiPrompt);
      if (video.aiStyle) setSelectedStyle(video.aiStyle);
      if (video.subtitlesEnabled) setSubtitlesEnabled(video.subtitlesEnabled === "true");
      if (video.subtitleLang) setSubtitleLang(video.subtitleLang);
      if (video.status === "completed") setViewMode("edited");
    }
  }, [video]);

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    processMutation.mutate();
  };

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const isProcessing = video && ["processing", "removing_bg", "generating_bg", "compositing"].includes(video.status);

  if (!videoId) {
    return (
      <ClassicWindow title="MagicEdit - Error">
        <div className="flex items-center justify-center h-full bg-gray-100">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-2" />
            <p className="text-lg font-bold">No video selected</p>
            <button className="win-btn mt-4" onClick={() => setLocation("/")}>
              Go Back to Upload
            </button>
          </div>
        </div>
      </ClassicWindow>
    );
  }

  if (isLoading) {
    return (
      <ClassicWindow title="MagicEdit - Loading...">
        <div className="flex items-center justify-center h-full bg-gray-100">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </ClassicWindow>
    );
  }

  if (error || !video) {
    return (
      <ClassicWindow title="MagicEdit - Error">
        <div className="flex items-center justify-center h-full bg-gray-100">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-2" />
            <p className="text-lg font-bold">Video not found</p>
            <button className="win-btn mt-4" onClick={() => setLocation("/")}>
              Go Back to Upload
            </button>
          </div>
        </div>
      </ClassicWindow>
    );
  }

  return (
    <ClassicWindow
      title={`MagicEdit - ${video.originalFilename}`}
      menu={
        <div className="flex gap-1">
          <button
            className="win-btn flex items-center gap-1"
            onClick={() => setLocation(`/export?id=${videoId}`)}
            disabled={video.status !== "completed"}
          >
            <Save className="w-3 h-3" /> Export
          </button>
          <div className="w-[1px] bg-gray-400 mx-1 h-full block"></div>
          <button className="win-btn" title="Back to Upload" onClick={() => setLocation("/")}><RotateCcw className="w-3 h-3" /></button>
          <div className="w-[1px] bg-gray-400 mx-1 h-full block"></div>
          <div className="flex items-center gap-2 px-2 text-xs font-mono border-[inset] border-gray-400 bg-white">
            <span>Status: {statusMessages[video.status]}</span>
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
            {/* Video Player */}
            <video
              ref={videoRef}
              src={`/api/videos/${videoId}/file`}
              className="max-h-full max-w-full"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onEnded={() => setIsPlaying(false)}
            />

            {/* Processing Overlay */}
            {isProcessing && (
              <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center">
                <Loader2 className="w-12 h-12 text-white animate-spin mb-4" />
                <p className="text-white font-bold">{statusMessages[video.status]}</p>
                <div className="w-48 h-4 bg-gray-700 mt-4 border border-gray-500">
                  <div
                    className="h-full bg-[#000080] transition-all"
                    style={{ width: `${video.progress}%` }}
                  />
                </div>
                <p className="text-white text-sm mt-2">{video.progress}%</p>
              </div>
            )}

            {/* AI Result Overlay (placeholder - in real app this would be the processed video) */}
            {viewMode === 'edited' && video.status === 'completed' && (
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-br from-indigo-500/20 to-purple-500/20 mix-blend-overlay" />
            )}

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
                onClick={handlePlayPause}
               >
                 {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
               </button>
               {/* Scrubber */}
               <div
                 className="flex-1 h-4 bg-white border border-gray-600 relative box-border mx-1 shadow-[inset_1px_1px_0_#808080] cursor-pointer"
                 onClick={(e) => {
                   if (videoRef.current && duration) {
                     const rect = e.currentTarget.getBoundingClientRect();
                     const pos = (e.clientX - rect.left) / rect.width;
                     videoRef.current.currentTime = pos * duration;
                   }
                 }}
               >
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-[#000080]"
                    style={{ width: duration ? `${(currentTime / duration) * 100}%` : '0%' }}
                  />
               </div>
               <span className="font-mono text-xs border border-gray-400 px-1 bg-white">
                 {formatTime(currentTime)} / {formatTime(duration)}
               </span>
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
                disabled={!!isProcessing || !prompt.trim() || processMutation.isPending}
              >
                {processMutation.isPending || isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {statusMessages[video.status]}
                  </>
                ) : video.status === "completed" ? (
                  "Re-generate"
                ) : (
                  "Generate Background"
                )}
              </button>

              {processMutation.isError && (
                <div className="text-red-600 text-xs bg-red-100 border border-red-400 p-2">
                  {processMutation.error.message}
                </div>
              )}

              {isProcessing && (
                <div className="w-full h-5 bg-white border border-gray-600 p-[1px] relative">
                  <div className="h-full bg-[#000080] absolute top-0 left-0 transition-all duration-100" style={{width: `${video.progress}%`}}></div>
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] text-white mix-blend-difference font-mono">
                    {video.progress}%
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
