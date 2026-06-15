import React, { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ArrowLeft, Play, Pause, Maximize, Minimize, MoreVertical } from "lucide-react";

interface TutorialDoc {
  title: string;
  videoUrl?: string;
  videoUrlEn?: string;
  videoUrlUr?: string;
}

const TutorialPlayer: React.FC = () => {
  const { id } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef<number>(0);

  const [tutorial, setTutorial] = useState<TutorialDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [progress, setProgress] = useState(0);

  const lang = (search.get("lang") || localStorage.getItem("tutorial_lang") || "en") as "en" | "ur";

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, "tutorials", id)).then((snap) => {
      if (snap.exists()) setTutorial(snap.data() as TutorialDoc);
      setLoading(false);
    });
  }, [id]);

  const videoSrc = useMemo(() => {
    if (!tutorial) return "";
    const en = tutorial.videoUrlEn || tutorial.videoUrl || "";
    const ur = tutorial.videoUrlUr || "";
    return lang === "ur" ? ur || en : en || ur;
  }, [tutorial, lang]);

  useEffect(() => {
    let timeout: any;
    if (showControls && playing) {
      timeout = setTimeout(() => setShowControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls, playing]);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        if (window.screen.orientation && (window.screen.orientation as any).lock) {
          await (window.screen.orientation as any).lock("landscape").catch(() => {});
        }
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const handleInteraction = (e: any) => {
    const now = Date.now();
    const rect = containerRef.current!.getBoundingClientRect();
    const clientX = e.clientX || e.touches?.[0]?.clientX;
    const x = clientX - rect.left;

    if (now - lastTap.current < 300) {
      if (x < rect.width / 2) videoRef.current!.currentTime -= 10;
      else videoRef.current!.currentTime += 10;
      setShowControls(true);
    } else {
      setShowControls(!showControls);
    }
    lastTap.current = now;
  };

  if (loading) return <div className="h-screen bg-black flex items-center justify-center text-white">Loading...</div>;

  return (
    <div className="h-screen bg-black text-white flex flex-col overflow-hidden">
      
      {/* 1. TOP HEADER */}
      {!isFullscreen && (
        <div className="p-3 flex items-center justify-between bg-black z-50">
          <div className="flex items-center gap-4">
            <button onClick={() => navigate(-1)}><ArrowLeft /></button>
            <p className="text-sm font-medium truncate max-w-[250px]">{tutorial?.title}</p>
          </div>
          <MoreVertical size={20} className="text-gray-400" />
        </div>
      )}

      {/* 2. VIDEO PLAYER AREA */}
      <div 
        ref={containerRef}
        className={`relative bg-black flex items-center justify-center transition-all duration-500 
          ${isFullscreen ? 'w-screen h-screen' : 'w-full aspect-video shadow-2xl'}`}
        onClick={handleInteraction}
      >
        <video
          ref={videoRef}
          src={videoSrc}
          className="w-full h-full object-contain"
          playsInline
          autoPlay
          onTimeUpdate={() => setProgress((videoRef.current!.currentTime / videoRef.current!.duration) * 100)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />

        {/* CONTROLS OVERLAY */}
        <div className={`absolute inset-0 bg-black/40 flex flex-col justify-between p-4 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          
          <div className="flex justify-between items-center">
            {isFullscreen && <p className="text-sm font-medium truncate max-w-[80%]">{tutorial?.title}</p>}
            <div />
          </div>

          <div className="flex items-center justify-center">
            <button 
              onClick={(e) => { e.stopPropagation(); playing ? videoRef.current?.pause() : videoRef.current?.play(); }}
              className="bg-black/30 p-5 rounded-full backdrop-blur-md border border-white/10"
            >
              {playing ? <Pause size={35} fill="white"/> : <Play size={35} fill="white"/>}
            </button>
          </div>

          <div className="w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center text-[10px] text-gray-300 mb-1">
               <span>{new Date((videoRef.current?.currentTime || 0) * 1000).toISOString().substr(14, 5)} / {new Date((videoRef.current?.duration || 0) * 1000).toISOString().substr(14, 5)}</span>
            </div>
            
            <div className="relative h-1 w-full bg-white/20 rounded-full">
               <div className="absolute top-0 left-0 h-full bg-red-600 rounded-full" style={{width: `${progress}%`}} />
               <div className="absolute top-[-4px] h-3 w-3 bg-red-600 rounded-full" style={{left: `${progress}%`, marginLeft: '-6px'}} />
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={toggleFullscreen} className="p-1">
                {isFullscreen ? <Minimize size={22}/> : <Maximize size={22}/>}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. MINIMAL INFO SECTION */}
      {!isFullscreen && (
        <div className="flex-1 bg-black p-5">
          <h2 className="text-lg font-bold leading-tight">{tutorial?.title}</h2>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-gray-400 bg-white/10 px-2 py-0.5 rounded">Tutorial</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TutorialPlayer;
          
