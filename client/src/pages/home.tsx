import { useState } from "react";
import { useLocation } from "wouter";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { FileVideo, Upload, ArrowRight, X } from "lucide-react";

export default function Home() {
  const [_, setLocation] = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    // Simulate file drop
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
        setFile(droppedFile);
    } else {
        // Mock file for demo if no real file
        setFile(new File([""], "family_vacation_2025.mp4", { type: "video/mp4" }));
    }
  };

  const handleMockUpload = () => {
    setFile(new File([""], "my_kids_playing.mp4", { type: "video/mp4" }));
  };

  return (
    <ClassicWindow title="MagicEdit - Import Wizard">
      <div className="p-8 h-full flex flex-col items-center justify-center bg-gray-100">
        
        <div className="max-w-md w-full text-center space-y-6">
          <div className="mb-4">
            <h1 className="text-2xl font-bold mb-1 font-sans">Step 1: Select Video Source</h1>
            <p className="text-gray-600 text-sm">Please select the video file you wish to process.</p>
          </div>

          {!file ? (
            <div 
              className={`border-2 border-dashed p-12 flex flex-col items-center gap-4 cursor-pointer transition-colors ${isDragging ? 'bg-blue-50 border-blue-500' : 'bg-white border-gray-400 hover:bg-gray-50'}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleMockUpload}
            >
              <div className="w-16 h-16 bg-gray-200 flex items-center justify-center rounded-none border border-gray-400 shadow-[inset_1px_1px_0_#fff,1px_1px_0_#000]">
                <Upload className="w-8 h-8 text-gray-600" />
              </div>
              <div className="text-center">
                <p className="font-bold mb-1">Drag & Drop Video Here</p>
                <p className="text-xs text-gray-500">Supports .MOV, .MP4, .WEBM</p>
              </div>
            </div>
          ) : (
             <div className="bg-white border border-gray-600 p-2 shadow-[inset_2px_2px_0_#808080]">
                <div className="flex items-center justify-between bg-[#000080] text-white px-2 py-1 mb-2">
                   <span className="text-xs font-bold">Preview: {file.name}</span>
                   <button onClick={() => setFile(null)} className="hover:bg-red-500 p-0.5"><X className="w-3 h-3" /></button>
                </div>
                <div className="bg-black aspect-video flex items-center justify-center w-full mb-2 border border-[inset] border-gray-500">
                   <FileVideo className="w-12 h-12 text-gray-500" />
                </div>
                <div className="text-left text-xs font-mono text-gray-600">
                   Size: 24.5 MB<br/>
                   Length: 00:15
                </div>
             </div>
          )}

          <div className="flex justify-center pt-4 gap-4">
             {file && (
                <button 
                className="win-btn win-btn-primary flex items-center gap-2 px-6 py-1 text-lg"
                onClick={() => setLocation("/edit")}
                >
                Next <ArrowRight className="w-4 h-4" />
                </button>
             )}
          </div>
        </div>

      </div>
    </ClassicWindow>
  );
}
