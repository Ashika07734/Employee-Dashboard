import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Camera, Check, RotateCcw } from 'lucide-react';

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
      <div className="max-w-2xl w-full bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 text-center">Identity Verification</h1>
          <p className="text-center text-gray-500 mt-2">Employee ID: {id}</p>
        </div>
        
        <div className="relative w-full aspect-video bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center mb-6 shadow-inner border border-gray-200">
          
          {/* Live Video Feed (Hidden when photo is taken) */}
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            muted
            className={`absolute top-0 left-0 w-full h-full object-cover ${hasPhoto ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          />
          
          {/* Captured Photo Canvas */}
          <canvas 
            ref={photoCanvasRef} 
            className={`absolute top-0 left-0 w-full h-full object-cover ${!hasPhoto ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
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
            className={`absolute top-0 left-0 w-full h-full object-cover cursor-crosshair z-10 touch-none ${!hasPhoto ? 'hidden' : 'block'}`}
          />
          
          {!stream && !hasPhoto && (
            <div className="text-white text-center p-4 z-20">
              <p>Requesting camera access...</p>
            </div>
          )}
          
          {hasPhoto && (
            <div className="absolute top-4 left-4 right-4 bg-white/90 backdrop-blur-sm text-center py-2 px-4 rounded-md shadow-md z-20 pointer-events-none text-red-600 font-semibold border border-red-100 animate-pulse">
              Please sign your name on the photo above
            </div>
          )}
        </div>
        
        {/* Controls */}
        <div className="flex justify-center flex-wrap gap-4 mt-8">
          {!hasPhoto ? (
            <button 
              onClick={takePhoto}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all font-medium shadow-md"
            >
              <Camera size={20} />
              Capture Photo
            </button>
          ) : (
            <>
              <button 
                onClick={retakePhoto}
                className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-all font-medium shadow-sm"
              >
                <RotateCcw size={20} />
                Retake
              </button>
              
              <button 
                onClick={mergeAndSaveImage}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all font-medium shadow-md"
              >
                <Check size={20} />
                Verify & Continue
              </button>
            </>
          )}
        </div>
        
      </div>
    </div>
  );
}

export default Details;
