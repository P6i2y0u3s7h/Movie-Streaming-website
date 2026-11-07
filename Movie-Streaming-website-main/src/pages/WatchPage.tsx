import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiArrowLeft, FiPlay, FiPause, FiVolume2, FiVolumeX,
  FiMaximize, FiMinimize, FiSkipForward, FiSkipBack,
  FiSettings, FiList
 } from 'react-icons/fi';
 import YouTubeVideo from 'youtube-video-element/react';
 import {
  getMovieDetails,
  getTVDetails,
  getTrailer,
  getMovieVideos,
  getTVVideos
 } from '../services/tmdb';
 import { updateContinueWatching } from '../firebase/firestore';
 import { useAuth } from '../contexts/AuthContext';
 import { useProfile } from '../contexts/ProfileContext';
 import { useWatchHistory } from '../contexts/WatchHistoryContext';
 import type { Movie, Video } from '../types';

 const WatchPage: React.FC = () => {
  const { type = 'movie', id } = useParams<{ type: string; id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { activeProfile } = useProfile();
  const { addToHistory } = useWatchHistory();
  const initialMedia = (location.state as { movie?: Movie })?.movie || null;
  const [media, setMedia] = useState<Movie | null>(initialMedia);
  const [trailer, setTrailer] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // youtube-video-element ref
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasSavedHistoryRef = useRef<boolean>(false);

  useEffect(() => {
    if (!id) return;
    hasSavedHistoryRef.current = false;
    setLoading(true);

    const fetchDetails = type === 'tv' ? getTVDetails : getMovieDetails;
    const fetchVideos = type === 'tv' ? getTVVideos : getMovieVideos;

    fetchDetails(Number(id))
      .then(async (data: Movie) => {
        setMedia(data);
        let t = data.videos?.results ? getTrailer(data.videos.results) : null;
        if (!t) {
          try {
            const vData = await fetchVideos(Number(id));
            t = getTrailer(vData?.results || []) || null;
          } catch {
            // ignore
          }
        }
        setTrailer(t || null);
      })
      .catch(async (err) => {
        console.error('Failed to fetch details:', err);
        try {
          const vData = await fetchVideos(Number(id));
          const t = getTrailer(vData?.results || []);
          if (t) setTrailer(t);
        } catch {
          // ignore
        }
      })
      .finally(() => setLoading(false));
  }, [id, type]);

  // Save watch history when movie is loaded / begins playback
  useEffect(() => {
    if (media && media.id && !hasSavedHistoryRef.current) {
      hasSavedHistoryRef.current = true;
      addToHistory({
        movieId: media.id,
        mediaType: (type as 'movie' | 'tv') || 'movie',
        title: media.title || media.name || 'Untitled',
        poster_path: media.poster_path ?? null,
        backdrop_path: media.backdrop_path ?? null,
        progress: 0,
      }).catch((err) => {
        console.warn('Failed to add to watch history:', err);
      });
    }
  }, [media, type, addToHistory]);

  useEffect(() => {
    if (!playerRef.current) return;
    if (playing) {
      playerRef.current.play?.().catch(() => {});
    } else {
      playerRef.current.pause?.();
    }
  }, [playing]);

  useEffect(() => {
    if (!playerRef.current) return;
    playerRef.current.muted = muted;
    playerRef.current.volume = volume;
  }, [muted, volume]);

  const handleMouseMove = () => {
    setShowControls(true);
    clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3000);
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    const newTime = fraction * duration;
    if (playerRef.current) {
      playerRef.current.currentTime = newTime;
      setProgress(newTime);
    }
  };

  const skip = (seconds: number) => {
    if (playerRef.current) {
      const newTime = Math.max(0, Math.min(duration, playerRef.current.currentTime + seconds));
      playerRef.current.currentTime = newTime;
      setProgress(newTime);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setFullscreen(true);
    } else {
      document.exitFullscreen();
      setFullscreen(false);
    }
  };

  const title = media?.title || media?.name || 'Loading...';
  const progressPercent = duration > 0 ? (progress / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (buffered / duration) * 100 : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!trailer) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center text-center px-4">
        <div className="text-6xl mb-6">🎬</div>
        <h2 className="text-2xl font-bold mb-2">{title}</h2>
        <p className="text-white/50 mb-6">
          No trailer available for this title yet.
        </p>
        <p className="text-white/30 text-sm mb-8">
          In a production app, this would play the full video from your CDN or streaming provider.
        </p>
        <button onClick={() => navigate(-1)} className="btn-primary">
          <FiArrowLeft size={18} /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen bg-black flex flex-col"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      {/* Video Player */}
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full h-screen">
          <YouTubeVideo
            ref={playerRef}
            src={`https://www.youtube-nocookie.com/watch?v=${trailer.key}`}
            autoplay={playing}
            muted={muted}
            controls={false}
            style={{ width: '100%', height: '100%', border: 'none' }}
            onPlay={() => {
              if (media && media.id && !hasSavedHistoryRef.current) {
                hasSavedHistoryRef.current = true;
                addToHistory({
                  movieId: media.id,
                  mediaType: (type as 'movie' | 'tv') || 'movie',
                  title: media.title || media.name || 'Untitled',
                  poster_path: media.poster_path ?? null,
                  backdrop_path: media.backdrop_path ?? null,
                  progress: 0,
                }).catch(() => {});
              }
            }}
            onTimeUpdate={(e: React.SyntheticEvent<HTMLVideoElement>) => {
              const target = e.currentTarget;
              if (target) {
                setProgress(target.currentTime || 0);
                if (target.buffered && target.buffered.length > 0) {
                  setBuffered(target.buffered.end(target.buffered.length - 1) || 0);
                }
                if (media && Math.floor(target.currentTime) > 0 && Math.floor(target.currentTime) % 30 === 0) {
                  const currentDuration = target.duration || duration;
                  const calculatedProgress = currentDuration > 0
                    ? Math.min(100, Math.round((target.currentTime / currentDuration) * 100))
                    : 0;

                  addToHistory({
                    movieId: media.id,
                    mediaType: (type as 'movie' | 'tv') || 'movie',
                    title: media.title || media.name || '',
                    poster_path: media.poster_path ?? null,
                    backdrop_path: media.backdrop_path ?? null,
                    progress: calculatedProgress,
                  }).catch(() => {});

                  if (currentUser) {
                    updateContinueWatching(currentUser.uid, {
                      movieId: media.id,
                      mediaType: type as 'movie' | 'tv',
                      title: media.title || media.name || '',
                      poster_path: media.poster_path,
                      backdrop_path: media.backdrop_path,
                      currentTime: target.currentTime,
                      duration: currentDuration,
                    }).catch(() => {});
                  }
                }
              }
            }}
            onLoadedMetadata={(e: React.SyntheticEvent<HTMLVideoElement>) => {
              if (e.currentTarget?.duration) {
                setDuration(e.currentTarget.duration);
              }
            }}
          />
        </div>
      </div>

      {/* Controls Overlay */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col justify-between"
            style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.7) 0%, transparent 30%, transparent 60%, rgba(0,0,0,0.9) 100%)' }}
          >
            {/* Top bar */}
            <div className="flex items-center gap-4 p-4 md:p-6">
              <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-white hover:text-cv-red transition-colors">
                <FiArrowLeft size={22} />
              </button>
              <div>
                <h1 className="font-bold text-lg text-shadow">{title}</h1>
                <p className="text-white/50 text-sm">
                  {trailer.name}
                </p>
              </div>
            </div>

            {/* Center play/pause */}
            <div className="flex items-center justify-center">
              <motion.button
                onClick={() => setPlaying(!playing)}
                className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-cv-red transition-colors"
                whileTap={{ scale: 0.9 }}
              >
                {playing ? <FiPause size={28} /> : <FiPlay size={28} fill="currentColor" />}
              </motion.button>
            </div>

            {/* Bottom controls */}
            <div className="p-4 md:p-6 space-y-2">
              {/* Progress bar */}
              <div className="flex items-center gap-3 text-sm text-white/80">
                <span>{formatTime(progress)}</span>
                <div
                  className="flex-1 h-1 bg-white/20 rounded-full cursor-pointer relative group"
                  onClick={handleSeek}
                >
                  {/* Buffered */}
                  <div
                    className="absolute inset-y-0 left-0 bg-white/30 rounded-full"
                    style={{ width: `${bufferedPercent}%` }}
                  />
                  {/* Progress */}
                  <div
                    className="absolute inset-y-0 left-0 bg-cv-red rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                  {/* Thumb */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-cv-red rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ left: `${progressPercent}%`, transform: 'translate(-50%, -50%)' }}
                  />
                </div>
                <span>{formatTime(duration)}</span>
              </div>

              {/* Buttons row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button onClick={() => skip(-10)}
                    className="text-white/80 hover:text-white transition-colors" aria-label="Seek back 10 seconds">
                    <FiSkipBack size={22} />
                  </button>
                  <button onClick={() => setPlaying(!playing)} className="text-white hover:text-cv-red transition-colors">
                    {playing ? <FiPause size={26} /> : <FiPlay size={26} fill="currentColor" />}
                  </button>
                  <button onClick={() => skip(10)}
                    className="text-white/80 hover:text-white transition-colors" aria-label="Seek forward 10 seconds">
                    <FiSkipForward size={22} />
                  </button>
                  <button onClick={() => setMuted(!muted)} className="text-white/80 hover:text-white transition-colors">
                    {muted ? <FiVolumeX size={20} /> : <FiVolume2 size={20} />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => { setVolume(Number(e.target.value)); setMuted(false); }}
                    className="w-20 accent-cv-red"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button className="text-white/80 hover:text-white transition-colors" aria-label="Episodes list">
                    <FiList size={20} />
                  </button>
                  <button className="text-white/80 hover:text-white transition-colors" aria-label="Settings">
                    <FiSettings size={20} />
                  </button>
                  <button onClick={toggleFullscreen} className="text-white/80 hover:text-white transition-colors">
                    {fullscreen ? <FiMinimize size={20} /> : <FiMaximize size={20} />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WatchPage;

