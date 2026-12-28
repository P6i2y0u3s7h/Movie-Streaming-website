import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiArrowLeft, FiPlay, FiPause, FiVolume2, FiVolumeX,
  FiMaximize, FiMinimize, FiSkipForward, FiSkipBack,
  FiSettings, FiWifiOff, FiRefreshCw
} from 'react-icons/fi';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  getMovieDetails,
  getTVDetails,
  getTrailer,
  getMovieVideos,
  getTVVideos
} from '../services/tmdb';
import { updateContinueWatching } from '../services/watchHistoryService';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import { initYouTubePlayer } from '../services/youtubeApi';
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
  const [buffering, setBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const { isOnline, isSlowConnection } = useNetworkStatus();
  const [quality, setQuality] = useState<string>(() => (isSlowConnection ? 'medium' : 'default'));
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);
  const qualityRef = useRef(quality);
  const isSlowConnectionRef = useRef(isSlowConnection);
  mutedRef.current = muted;
  volumeRef.current = volume;
  qualityRef.current = quality;
  isSlowConnectionRef.current = isSlowConnection;
  const controlsTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ytPlayerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasSavedHistoryRef = useRef<boolean>(false);
  const lastSavedBucketRef = useRef<number>(-1);
  const latestTimeRef = useRef<{ currentTime: number; duration: number }>({
    currentTime: 0,
    duration: 0,
  });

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

  // Initialize YouTube Player via official IFrame API with proper origin
  useEffect(() => {
    if (!trailer?.key) return;

    let destroyed = false;
    let timer: ReturnType<typeof setInterval>;
    lastSavedBucketRef.current = -1;

    const persistPlayback = (curTime: number, totalDur: number, isCompleted = false) => {
      if (!media || !media.id || !currentUser || !activeProfile) return;
      const safeDur = totalDur > 0 ? totalDur : latestTimeRef.current.duration;
      const pct = isCompleted
        ? 100
        : safeDur > 0
        ? Math.min(100, Math.round((curTime / safeDur) * 100))
        : 0;

      hasSavedHistoryRef.current = true;

      addToHistory({
        movieId: media.id,
        mediaType: (type as 'movie' | 'tv') || 'movie',
        title: media.title || media.name || 'Untitled',
        poster_path: media.poster_path ?? null,
        backdrop_path: media.backdrop_path ?? null,
        progress: pct,
        duration: safeDur,
        completed: isCompleted || pct >= 95,
      }).catch((err) => {
        console.warn('[WatchPage] Failed to save watch history:', err);
      });

      if (curTime > 0 && !isCompleted) {
        updateContinueWatching(currentUser.uid, activeProfile.profileId, {
          movieId: media.id,
          mediaType: (type as 'movie' | 'tv') || 'movie',
          title: media.title || media.name || 'Untitled',
          poster_path: media.poster_path,
          backdrop_path: media.backdrop_path,
          currentTime: curTime,
          duration: safeDur,
        }).catch(() => {});
      }
    };

    const init = async () => {
      try {
        const player = await initYouTubePlayer('youtube-player-mount', trailer.key, {
          autoplay: true,
          controls: false,
          muted: mutedRef.current,
          onReady: (p) => {
            if (destroyed) {
              try { p.destroy?.(); } catch {}
              return;
            }
            ytPlayerRef.current = p;
            try {
              p.setVolume?.(volumeRef.current * 100);
              if (mutedRef.current) p.mute?.(); else p.unMute?.();
              const initialQuality = isSlowConnectionRef.current ? 'medium' : qualityRef.current;
              if (initialQuality !== 'default') {
                p.setPlaybackQuality?.(initialQuality);
              }
              const dur = p.getDuration?.() || 0;
              if (dur > 0) {
                setDuration(dur);
                latestTimeRef.current.duration = dur;
              }
              if (!hasSavedHistoryRef.current) {
                persistPlayback(0, dur, false);
              }
            } catch {}
          },
          onStateChange: (event) => {
            if (destroyed) return;
            const p = ytPlayerRef.current;
            const cur = p?.getCurrentTime?.() || latestTimeRef.current.currentTime || 0;
            const dur = p?.getDuration?.() || latestTimeRef.current.duration || 0;

            // 1 = PLAYING, 2 = PAUSED, 3 = BUFFERING, 0 = ENDED
            if (event.data === 3) {
              setBuffering(true);
            } else if (event.data === 1) {
              setBuffering(false);
              setPlaybackError(null);
              setPlaying(true);
              if (!hasSavedHistoryRef.current) {
                persistPlayback(cur, dur, false);
              }
            } else if (event.data === 2) {
              setBuffering(false);
              setPlaying(false);
              persistPlayback(cur, dur, false);
            } else if (event.data === 0) {
              setBuffering(false);
              setPlaying(false);
              persistPlayback(dur || cur, dur, true);
            }
          },
          onError: () => {
            if (destroyed) return;
            setBuffering(false);
            setPlaybackError(
              navigator.onLine
                ? 'Playback interrupted. Check your connection or try again.'
                : 'You are offline. Playback will resume when connection returns.'
            );
          },
        });

        if (!destroyed) {
          ytPlayerRef.current = player;
        }
      } catch (err) {
        console.warn('YouTube Player initialization notice:', err);
      }
    };

    init();

    // Tracking interval for progress, duration, and buffered status
    timer = setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || typeof p.getCurrentTime !== 'function') return;

      try {
        const cur = p.getCurrentTime() || 0;
        const dur = p.getDuration() || 0;
        const loaded = p.getVideoLoadedFraction() || 0;

        latestTimeRef.current = { currentTime: cur, duration: dur };
        setProgress(cur);
        if (dur > 0) {
          setDuration(dur);
          setBuffered(loaded * dur);
        }

        // Save progress at most once every 15 seconds of playback
        const bucket = Math.floor(cur / 15);
        if (media && bucket > 0 && bucket !== lastSavedBucketRef.current) {
          lastSavedBucketRef.current = bucket;
          persistPlayback(cur, dur, false);
        }
      } catch {
        // state changes in transition
      }
    }, 250);

    return () => {
      destroyed = true;
      clearInterval(timer);
      if (latestTimeRef.current.currentTime > 0 && media?.id && currentUser && activeProfile) {
        persistPlayback(
          latestTimeRef.current.currentTime,
          latestTimeRef.current.duration,
          false
        );
      }
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
    };
  }, [trailer?.key, media, type, currentUser, activeProfile, addToHistory]);

  // Sync play/pause with player
  useEffect(() => {
    const p = ytPlayerRef.current;
    if (!p || typeof p.playVideo !== 'function') return;
    try {
      if (playing) {
        p.playVideo();
      } else {
        p.pauseVideo();
      }
    } catch {}
  }, [playing]);

  // Sync volume/mute with player
  useEffect(() => {
    const p = ytPlayerRef.current;
    if (!p || typeof p.setVolume !== 'function') return;
    try {
      p.setVolume(volume * 100);
      if (muted) {
        p.mute();
      } else {
        p.unMute();
      }
    } catch {}
  }, [muted, volume]);

  // Auto-resume playback when connection is restored
  useEffect(() => {
    if (isOnline && playbackError) {
      const p = ytPlayerRef.current;
      if (p && typeof p.seekTo === 'function') {
        try {
          if (latestTimeRef.current.currentTime > 0) {
            p.seekTo(latestTimeRef.current.currentTime, true);
          }
          p.playVideo?.();
          setPlaybackError(null);
        } catch {}
      }
    }
  }, [isOnline, playbackError]);

  const handleQualityChange = (nextQuality: string) => {
    setQuality(nextQuality);
    setShowQualityMenu(false);
    const p = ytPlayerRef.current;
    if (p && typeof p.setPlaybackQuality === 'function') {
      try {
        p.setPlaybackQuality(nextQuality);
      } catch {}
    }
  };

  const handleRetryPlayback = () => {
    const p = ytPlayerRef.current;
    setPlaybackError(null);
    if (p && typeof p.playVideo === 'function') {
      try {
        if (latestTimeRef.current.currentTime > 0) {
          p.seekTo(latestTimeRef.current.currentTime, true);
        }
        p.playVideo();
      } catch {}
    }
  };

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
    const p = ytPlayerRef.current;
    if (p && typeof p.seekTo === 'function') {
      try {
        p.seekTo(newTime, true);
        setProgress(newTime);
      } catch {}
    }
  };

  const skip = (seconds: number) => {
    const p = ytPlayerRef.current;
    if (p && typeof p.getCurrentTime === 'function') {
      try {
        const cur = p.getCurrentTime() || 0;
        const newTime = Math.max(0, Math.min(duration, cur + seconds));
        p.seekTo(newTime, true);
        setProgress(newTime);
      } catch {}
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
      <div className="flex-1 flex items-center justify-center relative">
        <div className="w-full h-screen pointer-events-none">
          <div
            id="youtube-player-mount"
            className="w-full h-full border-none"
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Buffering Indicator */}
        {buffering && isOnline && !playbackError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-20 bg-black/35">
            <div className="w-12 h-12 border-4 border-cv-red border-t-transparent rounded-full animate-spin mb-3" />
            <span className="text-xs font-semibold tracking-wide text-white/80">
              Buffering stream...
            </span>
          </div>
        )}

        {/* Offline / Playback Interruption Overlay */}
        {(!isOnline || playbackError) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-30 bg-black/85 backdrop-blur-md px-4 text-center">
            <FiWifiOff size={36} className="text-cv-red mb-3" />
            <h3 className="text-lg font-bold text-white mb-1">
              {!isOnline ? 'Connection Lost' : 'Playback Interrupted'}
            </h3>
            <p className="text-sm text-white/60 max-w-sm mb-5">
              {playbackError || 'Waiting for internet connection to resume playback...'}
            </p>
            <button
              onClick={handleRetryPlayback}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cv-red hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <FiRefreshCw size={15} />
              Retry Playback
            </button>
          </div>
        )}
      </div>

      {/* Controls Overlay */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col justify-between p-6 bg-gradient-to-t from-black/80 via-transparent to-black/60 pointer-events-auto"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => navigate(-1)}
                className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                aria-label="Go back"
              >
                <FiArrowLeft size={24} />
                <span className="text-sm font-medium">Back</span>
              </button>
              <div className="text-center">
                <h1 className="text-lg font-bold text-white drop-shadow">{title}</h1>
                <p className="text-xs text-white/60">Now Playing</p>
              </div>
              <div className="w-16" />
            </div>

            {/* Bottom Controls */}
            <div className="space-y-4">
              {/* Progress Bar */}
              <div
                className="relative h-1.5 bg-white/20 hover:h-2.5 rounded-full cursor-pointer transition-all duration-150 group"
                onClick={handleSeek}
              >
                {/* Buffered */}
                <div
                  className="absolute left-0 top-0 h-full bg-white/30 rounded-full"
                  style={{ width: `${bufferedPercent}%` }}
                />
                {/* Played */}
                <div
                  className="absolute left-0 top-0 h-full bg-cv-red rounded-full flex items-center justify-end"
                  style={{ width: `${progressPercent}%` }}
                >
                  <div className="w-3.5 h-3.5 bg-cv-red rounded-full shadow scale-0 group-hover:scale-100 transition-transform -mr-1.5" />
                </div>
              </div>

              {/* Control Buttons */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* Play/Pause */}
                  <button
                    onClick={() => setPlaying(!playing)}
                    className="text-white hover:text-cv-red transition-colors"
                    aria-label={playing ? 'Pause' : 'Play'}
                  >
                    {playing ? <FiPause size={24} /> : <FiPlay size={24} />}
                  </button>

                  {/* Skip Backward 10s */}
                  <button
                    onClick={() => skip(-10)}
                    className="text-white/80 hover:text-white transition-colors"
                    aria-label="Skip back 10 seconds"
                  >
                    <FiSkipBack size={20} />
                  </button>

                  {/* Skip Forward 10s */}
                  <button
                    onClick={() => skip(10)}
                    className="text-white/80 hover:text-white transition-colors"
                    aria-label="Skip forward 10 seconds"
                  >
                    <FiSkipForward size={20} />
                  </button>

                  {/* Volume */}
                  <div className="flex items-center gap-2 group">
                    <button
                      onClick={() => setMuted(!muted)}
                      className="text-white/80 hover:text-white transition-colors"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted || volume === 0 ? <FiVolumeX size={20} /> : <FiVolume2 size={20} />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(e) => {
                        setVolume(parseFloat(e.target.value));
                        setMuted(false);
                      }}
                      className="w-20 accent-cv-red opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer h-1"
                    />
                  </div>

                  {/* Time display */}
                  <span className="text-xs text-white/60 font-mono">
                    {formatTime(progress)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-4 relative">
                  {/* Quality Selector */}
                  <div className="relative">
                    <button
                      onClick={() => setShowQualityMenu((v) => !v)}
                      className="flex items-center gap-1.5 text-white/80 hover:text-white transition-colors cursor-pointer"
                      aria-label="Video quality"
                      title="Video Quality"
                    >
                      <FiSettings size={19} />
                      <span className="text-[11px] font-bold uppercase hidden sm:inline">
                        {quality === 'default' ? 'Auto' : quality === 'medium' ? '360p' : quality === 'large' ? '480p' : quality === 'hd720' ? '720p' : '1080p'}
                      </span>
                    </button>
                    {showQualityMenu && (
                      <div className="absolute bottom-9 right-0 w-36 bg-[#141420]/95 backdrop-blur-md border border-white/15 rounded-xl p-1.5 shadow-2xl z-40">
                        {[
                          { label: 'Auto', value: 'default' },
                          { label: '360p (Data Saver)', value: 'medium' },
                          { label: '480p', value: 'large' },
                          { label: '720p HD', value: 'hd720' },
                          { label: '1080p FHD', value: 'hd1080' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            onClick={() => handleQualityChange(opt.value)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              quality === opt.value
                                ? 'bg-cv-red text-white'
                                : 'text-white/80 hover:bg-white/10'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Fullscreen */}
                  <button
                    onClick={toggleFullscreen}
                    className="text-white/80 hover:text-white transition-colors"
                    aria-label="Fullscreen"
                  >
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
