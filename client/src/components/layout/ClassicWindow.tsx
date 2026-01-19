import React from "react";
import { Link, useLocation } from "wouter";

interface ClassicWindowProps {
  title: string;
  children: React.ReactNode;
  onClose?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  menu?: React.ReactNode;
}

export function ClassicWindow({ title, children, onClose, onMinimize, onMaximize, menu }: ClassicWindowProps) {
  const [location] = useLocation();

  return (
    <div className="win-window h-full w-full">
      <div className="win-title-bar select-none">
        <div className="flex items-center gap-2">
          <img src="https://cdn-icons-png.flaticon.com/512/2666/2666505.png" alt="icon" className="w-4 h-4 invert brightness-0" />
          <span>{title}</span>
        </div>
        <div className="flex gap-1">
          <button onClick={onMinimize} className="win-btn w-5 h-5 flex items-center justify-center p-0 font-bold leading-none min-w-0">_</button>
          <button onClick={onMaximize} className="win-btn w-5 h-5 flex items-center justify-center p-0 font-bold leading-none min-w-0">□</button>
          <button onClick={onClose} className="win-btn w-5 h-5 flex items-center justify-center p-0 font-bold leading-none min-w-0">×</button>
        </div>
      </div>
      
      {/* Menu Bar */}
      <div className="flex px-1 py-0.5 gap-2 text-sm mb-1 border-b border-white border-r-0 border-l-0 border-t-0 shadow-[0_1px_0_#808080]">
        <Link href="/">
          <span className={`cursor-pointer px-2 hover:bg-[#000080] hover:text-white ${location === '/' ? 'font-bold' : ''}`}>File</span>
        </Link>
        <Link href="/edit">
          <span className={`cursor-pointer px-2 hover:bg-[#000080] hover:text-white ${location === '/edit' ? 'font-bold' : ''}`}>Edit</span>
        </Link>
        <span className="cursor-pointer px-2 hover:bg-[#000080] hover:text-white text-gray-500">View</span>
        <span className="cursor-pointer px-2 hover:bg-[#000080] hover:text-white text-gray-500">Help</span>
      </div>

      {/* Toolbar - optional */}
      {menu && (
        <div className="p-1 flex gap-1 mb-1 border-b border-white border-r-0 border-l-0 border-t-0 shadow-[0_1px_0_#808080]">
          {menu}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 bg-[#808080] p-[2px] overflow-hidden">
        <div className="w-full h-full bg-white overflow-auto">
             {children}
        </div>
      </div>

      {/* Status Bar */}
      <div className="win-status-bar mt-1">
        <div className="win-status-item flex-1">Ready</div>
        <div className="win-status-item w-24">CAPS</div>
        <div className="win-status-item w-24">NUM</div>
      </div>
    </div>
  );
}
