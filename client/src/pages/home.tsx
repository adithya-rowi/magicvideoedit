import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { ClassicWindow } from "@/components/layout/ClassicWindow";
import { FileVideo, Upload, ArrowRight, X, Loader2 } from "lucide-react";
import type { Video } from "@shared/schema";

export default function Home() {
  const [_, setLocation] = useLocation();
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useMutation({
    mutationFn: async (videoFile: File): Promise<Video> => {
      const formData = new FormData();
      formData.append("video", videoFile);

      const response = await fetch("/api/videos/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to upload video");
      }

      return response.json();
    },
    onSuccess: (video) => {
      setLocation(`/edit?id=${video.id}`);
    },
  });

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
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith("video/")) {
      setFile(droppedFile);
      setPreviewUrl(URL.createObjectURL(droppedFile));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleClearFile = () => {
    setFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleNext = () => {
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <ClassicWindow title="MagicEdit - Import Wizard">
      <div className="p-8 h-full flex flex-col items-center justify-center bg-gray-100">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept="video/mp4,video/webm,video/quicktime,video/x-msvideo"
          className="hidden"
        />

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
              onClick={handleUploadClick}
            >
              <div className="w-16 h-16 bg-gray-200 flex items-center justify-center rounded-none border border-gray-400 shadow-[inset_1px_1px_0_#fff,1px_1px_0_#000]">
                <Upload className="w-8 h-8 text-gray-600" />
              </div>
              <div className="text-center">
                <p className="font-bold mb-1">Drag & Drop Video Here</p>
                <p className="text-xs text-gray-500">Or click to browse - Supports .MOV, .MP4, .WEBM, .AVI</p>
              </div>
            </div>
          ) : (
             <div className="bg-white border border-gray-600 p-2 shadow-[inset_2px_2px_0_#808080]">
                <div className="flex items-center justify-between bg-[#000080] text-white px-2 py-1 mb-2">
                   <span className="text-xs font-bold truncate max-w-[200px]">Preview: {file.name}</span>
                   <button onClick={handleClearFile} className="hover:bg-red-500 p-0.5" disabled={uploadMutation.isPending}>
                     <X className="w-3 h-3" />
                   </button>
                </div>
                <div className="bg-black aspect-video flex items-center justify-center w-full mb-2 border border-[inset] border-gray-500 overflow-hidden">
                   {previewUrl ? (
                     <video src={previewUrl} className="max-h-full max-w-full" />
                   ) : (
                     <FileVideo className="w-12 h-12 text-gray-500" />
                   )}
                </div>
                <div className="text-left text-xs font-mono text-gray-600">
                   Size: {formatFileSize(file.size)}<br/>
                   Type: {file.type || "video/mp4"}
                </div>
             </div>
          )}

          {uploadMutation.isError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2 text-sm">
              {uploadMutation.error.message}
            </div>
          )}

          <div className="flex justify-center pt-4 gap-4">
             {file && (
                <button
                  className="win-btn win-btn-primary flex items-center gap-2 px-6 py-1 text-lg disabled:opacity-50"
                  onClick={handleNext}
                  disabled={uploadMutation.isPending}
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      Next <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
             )}
          </div>
        </div>

      </div>
    </ClassicWindow>
  );
}
