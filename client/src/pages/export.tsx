import { useState } from "react";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { Download, Check } from "lucide-react";

export default function Export() {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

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

  return (
    <ClassicWindow title="Export Video - Wizard">
      <div className="p-8 max-w-2xl mx-auto h-full flex flex-col">
        
        <div className="bg-white border border-gray-600 p-8 flex-1 mb-4 shadow-[inset_2px_2px_0_#808080]">
          <h2 className="font-bold text-xl mb-6 flex items-center gap-2">
            <Download className="w-6 h-6" /> Export Options
          </h2>

          {!isComplete ? (
              <div className="space-y-6">
                <fieldset className="border border-gray-300 p-4 relative" disabled={isExporting}>
                  <legend className="px-1 text-sm bg-white">Video Quality</legend>
                  <div className="flex flex-col gap-2">
                    <label className="flex items-center gap-2">
                      <input type="radio" name="quality" defaultChecked /> 
                      <span className="font-bold">Standard Definition (720p)</span>
                      <span className="text-xs text-gray-500 ml-auto">~15MB</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="quality" /> 
                      <span className="font-bold">High Definition (1080p)</span>
                      <span className="text-xs text-gray-500 ml-auto">~45MB</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input type="radio" name="quality" /> 
                      <span className="font-bold">Ultra HD (4K)</span>
                      <span className="text-xs text-gray-500 ml-auto">~120MB</span>
                    </label>
                  </div>
                </fieldset>

                <fieldset className="border border-gray-300 p-4 relative" disabled={isExporting}>
                  <legend className="px-1 text-sm bg-white">Output Settings</legend>
                  <div className="grid grid-cols-[100px_1fr] gap-4 items-center">
                     <label className="text-right text-sm">Filename:</label>
                     <input type="text" className="win-input w-full border border-gray-400" defaultValue="my_edited_video_01.mp4" />
                     
                     <label className="text-right text-sm">Destination:</label>
                     <div className="flex gap-2">
                       <input type="text" className="win-input w-full border border-gray-400 bg-gray-100" value="C:\Users\Parent\Videos\" readOnly />
                       <button className="win-btn">Browse...</button>
                     </div>
                  </div>
                </fieldset>

                {isExporting && (
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                            <span>Rendering video...</span>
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
                  <h3 className="text-xl font-bold">Export Complete!</h3>
                  <p className="text-gray-600">Your video has been saved successfully.</p>
                  
                  <div className="flex gap-4 mt-4">
                      <button className="win-btn win-btn-primary px-4 py-2">Open Folder</button>
                      <button className="win-btn px-4 py-2">Watch Video</button>
                  </div>
              </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          {!isComplete ? (
            <>
                <button className="win-btn w-24" disabled={isExporting}>Cancel</button>
                <button 
                    className="win-btn w-32 win-btn-primary" 
                    onClick={handleExport}
                    disabled={isExporting}
                >
                    {isExporting ? 'Exporting...' : 'Export Video'}
                </button>
            </>
          ) : (
            <button className="win-btn w-24" onClick={() => setIsComplete(false)}>Close</button>
          )}
        </div>

      </div>
    </ClassicWindow>
  );
}
