import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Check, RotateCcw, User, ArrowLeft } from 'lucide-react';

function Details() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const videoRef = useRef(null);
  const photoCanvasRef = useRef(null);
  const signatureCanvasRef = useRef(null);
  
  const [stream, setStream] = useState(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Start the camera
  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' },
        audio: false 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera: ", err);
      alert("Could not access the camera. Please ensure permissions are granted.");
    }
  };

  useEffect(() => {
    startCamera();

    // INTENTIONAL BUG: Memory Leak / Resource Leak
    // The cleanup function intentionally DOES NOT call `track.stop()`
    // This will leave the camera active and light on even after navigating away
    return () => {
      // Intentionally empty to cause a resource leak
      // Correct implementation would be:
      // if (stream) {
      //   stream.getTracks().forEach(track => track.stop());
      // }
    };
  }, []); // Empty dependency array means this runs once on mount

  // Capture Photo
  const takePhoto = () => {
    if (!videoRef.current || !photoCanvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = photoCanvasRef.current;
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Initialize signature canvas to same dimensions
    if (signatureCanvasRef.current) {
      const sigCanvas = signatureCanvasRef.current;
      sigCanvas.width = canvas.width;
      sigCanvas.height = canvas.height;
    }
    
    setHasPhoto(true);
  };

  // Retake Photo
  const retakePhoto = () => {
    setHasPhoto(false);
    // Clear signature canvas
    if (signatureCanvasRef.current) {
      const ctx = signatureCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, signatureCanvasRef.current.width, signatureCanvasRef.current.height);
    }
  };

  // Signature Drawing Logic
  const startDrawing = (e) => {
    if (!hasPhoto) return;
    const canvas = signatureCanvasRef.current;
    const ctx = canvas.getContext('2d');
    
    const rect = canvas.getBoundingClientRect();
    // Scale factor is necessary if canvas CSS size differs from its intrinsic size
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.nativeEvent.clientX; // Ensure we use nativeEvent for accurate mouse coordinates
      clientY = e.nativeEvent.clientY;
    }
    
    ctx.beginPath();
    ctx.moveTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    setIsDrawing(true);
    e.preventDefault(); // Prevent scrolling on touch devices
  };

  const draw = (e) => {
    if (!isDrawing || !hasPhoto) return;
    
    const canvas = signatureCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    let clientX, clientY;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.nativeEvent.clientX;
      clientY = e.nativeEvent.clientY;
    }
    
    ctx.lineTo((clientX - rect.left) * scaleX, (clientY - rect.top) * scaleY);
    ctx.strokeStyle = 'red'; // High contrast signature
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    e.preventDefault();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Clear Signature
  const clearSignature = () => {
    if (signatureCanvasRef.current) {
      const ctx = signatureCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, signatureCanvasRef.current.width, signatureCanvasRef.current.height);
    }
  };

  // Merge Canvases and Convert to Blob/Base64
  const mergeAndSaveImage = () => {
    if (!hasPhoto || !photoCanvasRef.current || !signatureCanvasRef.current) return;
    
    const photoCanvas = photoCanvasRef.current;
    const sigCanvas = signatureCanvasRef.current;
    
    // Create a temporary canvas for merging
    const mergeCanvas = document.createElement('canvas');
    mergeCanvas.width = photoCanvas.width;
    mergeCanvas.height = photoCanvas.height;
    
    const ctx = mergeCanvas.getContext('2d');
    
    // Draw photo first
    ctx.drawImage(photoCanvas, 0, 0);
    // Draw signature on top
    ctx.drawImage(sigCanvas, 0, 0);
    
    // Convert to Base64
    const mergedImageBase64 = mergeCanvas.toDataURL('image/png');
    
    // Save to localStorage so Analytics page can access it
    localStorage.setItem(`audit_image_${id}`, mergedImageBase64);
    
    // Navigate to Analytics page
    navigate('/analytics');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4">
      {/* Dynamic Scanline Animation Style */}
      <style>{`
        @keyframes scan {
          from { transform: translateY(-100%); }
          to { transform: translateY(1000%); }
        }
        .scanline {
          height: 2px;
          background: rgba(255, 255, 255, 0.1);
          width: 100%;
          position: absolute;
          top: 0;
          z-index: 5;
          animation: scan 4s linear infinite;
        }
      `}</style>
      
      <div className="max-w-3xl w-full bg-white p-8 md:p-10 rounded-3xl shadow-2xl border border-gray-100">
        
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Identity Verification</h1>
            <p className="text-gray-500 mt-2 font-medium flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-500" />
              Employee <span className="text-indigo-600 font-bold bg-indigo-50 px-2.5 py-0.5 rounded-lg text-sm border border-indigo-100">#{String(id).padStart(4, '0')}</span>
            </p>
          </div>
          <button 
            onClick={() => navigate('/list')}
            className="p-3 bg-gray-50 rounded-2xl shadow-sm border border-gray-100 hover:bg-white hover:border-gray-300 transition-all group"
          >
            <ArrowLeft size={20} className="text-gray-500 group-hover:text-gray-900 group-hover:-translate-x-1 transition-transform" />
          </button>
        </div>
        
        <div className="relative w-full aspect-[4/3] md:aspect-video bg-gray-950 rounded-[2rem] overflow-hidden flex items-center justify-center mb-8 shadow-2xl group ring-4 ring-white">
          
          {/* Scientific/Camera Overlays (Only visible during live feed) */}
          {!hasPhoto && stream && (
            <>
              <div className="scanline" />
              <div className="absolute inset-0 z-10 border-[1.5rem] border-black/10 pointer-events-none" />
              <div className="absolute top-6 left-6 z-20 flex items-center gap-2">
                <div className="w-2.5 h-2.5 bg-red-600 rounded-full animate-pulse shadow-sm shadow-red-500" />
                <span className="text-[10px] font-mono text-white tracking-widest uppercase opacity-75">LIVE FEED</span>
              </div>
              {/* Corner brackets */}
              <div className="absolute top-6 right-6 w-8 h-8 border-t-2 border-r-2 border-white/40 z-20" />
              <div className="absolute bottom-6 right-6 w-8 h-8 border-b-2 border-r-2 border-white/40 z-20" />
              <div className="absolute top-6 left-6 w-8 h-8 border-t-2 border-l-2 border-white/40 z-20" />
              <div className="absolute bottom-6 left-6 w-8 h-8 border-b-2 border-l-2 border-white/40 z-20" />
            </>
          )}

          {/* Live Video Feed */}
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            muted
            className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-500 ${hasPhoto ? 'opacity-0' : 'opacity-100'}`}
          />
          
          {/* Captured Photo Canvas */}
          <canvas 
            ref={photoCanvasRef} 
            className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-500 ${!hasPhoto ? 'opacity-0' : 'opacity-100'}`}
          />
          
          {/* Signature Overlay Canvas */}
          <canvas 
            ref={signatureCanvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className={`absolute top-0 left-0 w-full h-full object-cover cursor-crosshair z-20 touch-none ${!hasPhoto ? 'hidden' : 'block animate-in fade-in zoom-in duration-300'}`}
          />
          
          {!stream && !hasPhoto && (
            <div className="text-white text-center p-6 z-30 flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-md">
                <Camera className="w-8 h-8 text-white/50 animate-pulse" />
              </div>
              <p className="font-medium text-gray-300 tracking-wide uppercase text-xs">Requesting secure camera access...</p>
            </div>
          )}
          
          {hasPhoto && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md text-center py-2.5 px-6 rounded-full shadow-2xl z-30 pointer-events-none text-red-600 font-bold border border-red-100 flex items-center gap-3">
              <span className="w-2 h-2 bg-red-600 rounded-full animate-ping" />
              SIGNATURE REQUIRED
            </div>
          )}
        </div>
        
        {/* Controls */}
        <div className="flex justify-center flex-wrap gap-4 mt-8 pt-8 border-t border-gray-100">
          {!hasPhoto ? (
            <button 
              onClick={takePhoto}
              className="flex items-center gap-3 px-10 py-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all font-bold shadow-xl hover:shadow-indigo-200 transform hover:-translate-y-1 active:scale-95"
            >
              <Camera size={22} />
              Take Snapshot
            </button>
          ) : (
            <>
              <button 
                onClick={retakePhoto}
                className="flex items-center gap-2 px-6 py-4 bg-white border border-gray-200 text-gray-700 rounded-2xl hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-4 focus:ring-gray-100 transition-all font-semibold shadow-sm"
              >
                <RotateCcw size={20} />
                Retake
              </button>
              
              <button 
                onClick={clearSignature}
                className="flex items-center gap-2 px-6 py-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 hover:bg-red-100 transition-all font-semibold"
              >
                Clear Signature
              </button>
              
              <button 
                onClick={mergeAndSaveImage}
                className="flex items-center gap-3 px-10 py-4 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all font-bold shadow-xl hover:shadow-emerald-200 transform hover:-translate-y-1 active:scale-95 ml-auto"
              >
                <Check size={22} />
                Verify Identity
              </button>
            </>
          )}
        </div>
        
      </div>
    </div>
  );
}

export default Details;
