import { useState } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { Download, Check, AlertCircle, Loader2, ArrowLeft } from "lucide-react";
import type { Video } from "@shared/schema";

export default function Export() {
  const [_, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const videoId = params.get("id");

  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [quality, setQuality] = useState("1080p");
  const [filename, setFilename] = useState("");

  const { data: video, isLoading, error } = useQuery<Video>({
    queryKey: ["/api/videos", videoId],
    enabled: !!videoId,
  });

  // Set default filename based on video
  useState(() => {
    if (video?.originalFilename) {
      const baseName = video.originalFilename.replace(/\.[^/.]+$/, "");
      setFilename(`${baseName}_edited.mp4`);
    }
  });

  const handleExport = () => {
    setIsExporting(true);
    let p = 0;
    const interval = setInterval(() => {
        p += 2;
        setProgress(p);
        if (p >= 100) {
            clearInterval(interval);
            setIsExporting(false);
            setIsComplete(true);
        }
    }, 50);
  };

  const handleDownload = () => {
    // Download the video file
    const link = document.createElement("a");
    link.href = `/api/videos/${videoId}/file`;
    link.download = filename || `video_${videoId}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!videoId) {
    return (
      <ClassicWindow title="Export Video - Error">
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
      <ClassicWindow title="Export Video - Loading...">
        <div className="flex items-center justify-center h-full bg-gray-100">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </ClassicWindow>
    );
  }

  if (error || !video) {
    return (
      <ClassicWindow title="Export Video - Error">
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

  const defaultFilename = filename || video.originalFilename.replace(/\.[^/.]+$/, "_edited.mp4");

  return (
    <ClassicWindow title={`Export Video - ${video.originalFilename}`}>
      <div className="p-8 max-w-2xl mx-auto h-full flex flex-col">

        <div className="bg-white border border-gray-600 p-8 flex-1 mb-4 shadow-[inset_2px_2px_0_#808080]">
          <h2 className="font-bold text-xl mb-6 flex items-center gap-2">
            <Download className="w-6 h-6" /> Export Options
          </h2>

          {video.status !== "completed" && (
            <div className="bg-yellow-100 border border-yellow-400 p-4 mb-6 flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-yellow-800">Video not processed yet</p>
                <p className="text-sm text-yellow-700">
                  Please go back to the editor and generate the AI background first.
                </p>
                <button
                  className="win-btn mt-2"
                  onClick={() => setLocation(`/edit?id=${videoId}`)}
                >
                  <ArrowLeft className="w-3 h-3 mr-1 inline" />
                  Back to Editor
                </button>
              </div>
            </div>
          )}

          {!isComplete ? (
              <div className="space-y-6">
                <fieldset className="border border-gray-300 p-4 relative" disabled={isExporting}>
                  <legend className="px-1 text-sm bg-white">Video Quality</legend>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="quality"
                        value="720p"
                        checked={quality === "720p"}
                        onChange={() => setQuality("720p")}
                      />
                      <span className="font-bold">Standard Definition (720p)</span>
                      <span className="text-xs text-gray-500 ml-auto">~15MB</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="quality"
                        value="1080p"
                        checked={quality === "1080p"}
                        onChange={() => setQuality("1080p")}
                      />
                      <span className="font-bold">High Definition (1080p)</span>
                      <span className="text-xs text-gray-500 ml-auto">~45MB</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="quality"
                        value="4k"
                        checked={quality === "4k"}
                        onChange={() => setQuality("4k")}
                      />
                      <span className="font-bold">Ultra HD (4K)</span>
                      <span className="text-xs text-gray-500 ml-auto">~120MB</span>
                    </label>
                  </div>
                </fieldset>

                <fieldset className="border border-gray-300 p-4 relative" disabled={isExporting}>
                  <legend className="px-1 text-sm bg-white">Output Settings</legend>
                  <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                     <label className="text-right text-sm">Filename:</label>
                     <input
                       type="text"
                       className="win-input w-full border border-gray-400"
                       value={filename || defaultFilename}
                       onChange={(e) => setFilename(e.target.value)}
                     />

                     <label className="text-right text-sm">AI Prompt:</label>
                     <div className="text-sm text-gray-600 italic">
                       {video.aiPrompt || "No prompt set"}
                     </div>

                     <label className="text-right text-sm">Style:</label>
                     <div className="text-sm text-gray-600">
                       {video.aiStyle || "Default"}
                     </div>
                  </div>
                </fieldset>

                {isExporting && (
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                            <span>Preparing download...</span>
                            <span>{progress}%</span>
                        </div>
                        <div className="w-full h-6 bg-white border border-gray-600 p-[1px] relative">
                            <div className="h-full bg-[#000080]" style={{width: `${progress}%`}}></div>
                        </div>
                    </div>
                )}
              </div>
          ) : (
              <div className="flex flex-col items-center justify-center h-full space-y-4">
                  <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center text-white">
                      <Check className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-bold">Export Ready!</h3>
                  <p className="text-gray-600">Your video is ready to download.</p>

                  <div className="flex gap-4 mt-4">
                      <button
                        className="win-btn win-btn-primary px-4 py-2 flex items-center gap-2"
                        onClick={handleDownload}
                      >
                        <Download className="w-4 h-4" />
                        Download Video
                      </button>
                      <button
                        className="win-btn px-4 py-2"
                        onClick={() => setLocation(`/edit?id=${videoId}`)}
                      >
                        Back to Editor
                      </button>
                  </div>
              </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          {!isComplete ? (
            <>
                <button
                  className="win-btn w-24"
                  disabled={isExporting}
                  onClick={() => setLocation(`/edit?id=${videoId}`)}
                >
                  Back
                </button>
                <button
                    className="win-btn w-32 win-btn-primary"
                    onClick={handleExport}
                    disabled={isExporting || video.status !== "completed"}
                >
                    {isExporting ? 'Preparing...' : 'Export Video'}
                </button>
            </>
          ) : (
            <button className="win-btn w-24" onClick={() => setLocation("/")}>Done</button>
          )}
        </div>

      </div>
    </ClassicWindow>
  );
}
