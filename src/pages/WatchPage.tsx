import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiArrowLeft, FiPlay, FiPause, FiVolume2, FiVolumeX,
  FiMaximize, FiMinimize, FiSkipForward, FiSkipBack,
  FiSettings, FiWifiOff, FiRefreshCw, FiChevronDown,
  FiList, FiCheckCircle
} from 'react-icons/fi';
import { FaYoutube } from 'react-icons/fa';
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
  const trailerTitle = trailer?.name || title;
  const youtubeWatchUrl = trailer?.key
    ? `https://www.youtube.com/watch?v=${trailer.key}`
    : null;
  const qualityLabel =
    quality === 'default'
      ? 'Auto'
      : quality === 'medium'
      ? '360p'
      : quality === 'large'
      ? '480p'
      : quality === 'hd720'
      ? '720p'
      : '1080p';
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
      className="cv-player-root"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      {/* Video Player Stage (16:9 centered) */}
      <div className="cv-player-stage">
        <div className="cv-player-frame pointer-events-none">
          <div id="youtube-player-mount" />
        </div>

        {/* Buffering Indicator (centered on video) */}
        {buffering && isOnline && !playbackError && (
          <div className="cv-player-center-overlay">
            <div className="w-12 h-12 border-4 border-cv-red border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold tracking-wide text-white/85">
              Buffering stream...
            </span>
          </div>
        )}

        {/* Offline / Playback Interruption Overlay */}
        {(!isOnline || playbackError) && (
          <div className="cv-player-center-overlay cv-player-center-overlay--interactive">
            <FiWifiOff size={36} className="text-cv-red" />
            <h3 className="text-lg font-bold text-white">
              {!isOnline ? 'Connection Lost' : 'Playback Interrupted'}
            </h3>
            <p className="text-sm text-white/65 max-w-sm">
              {playbackError || 'Waiting for internet connection to resume playback...'}
            </p>
            <button
              onClick={handleRetryPlayback}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cv-red hover:bg-red-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              style={{ padding: '10px 20px' }}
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
            transition={{ duration: 0.2 }}
            className="cv-player-overlay"
          >
            {/* Top Header: Back + Trailer/Channel | Movie Title + Now Playing */}
            <div className="cv-player-header">
              <div className="cv-player-header-left">
                <button
                  onClick={() => navigate(-1)}
                  className="cv-player-back-btn"
                  aria-label="Go back"
                >
                  <FiArrowLeft size={18} />
                  <span className="cv-player-back-label">Back</span>
                </button>
                <div className="cv-player-title-group">
                  <h2 className="cv-player-title">{trailerTitle}</h2>
                  <p className="cv-player-subtitle">
                    CineVault
                    <FiCheckCircle size={11} className="inline-block ml-1 opacity-75" />
                  </p>
                </div>
              </div>

              <div className="cv-player-header-center">
                <div className="cv-player-center-title-wrap">
                  <h1 className="cv-player-center-title">{title}</h1>
                  <span className="cv-player-now-playing">
                    <span className="cv-player-now-dot" />
                    Now Playing
                  </span>
                </div>
              </div>

              <div className="cv-player-header-right" />
            </div>

            {/* Bottom Controls */}
            <div className="cv-player-bottom">
              {/* Progress Bar */}
              <div
                className="cv-player-timeline"
                onClick={handleSeek}
                role="slider"
                aria-label="Playback progress"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(progress)}
              >
                <div
                  className="cv-player-timeline-buffered"
                  style={{ width: `${bufferedPercent}%` }}
                />
                <div
                  className="cv-player-timeline-played"
                  style={{ width: `${progressPercent}%` }}
                >
                  <div className="cv-player-timeline-handle" />
                </div>
              </div>

              {/* Control Bar: Left | Center (Time) | Right (Quality & Fullscreen) */}
              <div className="cv-player-controls">
                <div className="cv-player-controls-left">
                  <button
                    onClick={() => setPlaying(!playing)}
                    className="cv-player-ctrl-btn"
                    aria-label={playing ? 'Pause' : 'Play'}
                    title={playing ? 'Pause' : 'Play'}
                  >
                    {playing ? <FiPause size={21} /> : <FiPlay size={21} />}
                  </button>

                  <button
                    onClick={() => skip(-10)}
                    className="cv-player-ctrl-btn"
                    aria-label="Skip back 10 seconds"
                    title="Back 10s"
                  >
                    <FiSkipBack size={19} />
                  </button>

                  <button
                    onClick={() => skip(10)}
                    className="cv-player-ctrl-btn"
                    aria-label="Skip forward 10 seconds"
                    title="Forward 10s"
                  >
                    <FiSkipForward size={19} />
                  </button>

                  <div className="cv-player-volume">
                    <button
                      onClick={() => setMuted(!muted)}
                      className="cv-player-ctrl-btn"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      title={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted || volume === 0 ? <FiVolumeX size={19} /> : <FiVolume2 size={19} />}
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
                      aria-label="Volume"
                      className="cv-player-volume-slider"
                    />
                  </div>

                  <span className="cv-player-time">
                    {formatTime(progress)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="cv-player-controls-right">
                  {/* More Videos */}
                  <button
                    onClick={() => navigate(`/${type}/${id}`)}
                    className="cv-player-pill-btn hidden md:inline-flex"
                    title="More Videos & Details"
                    aria-label="More Videos"
                  >
                    <FiList size={14} />
                    <span>More Videos</span>
                  </button>

                  {/* YouTube Link */}
                  {youtubeWatchUrl && (
                    <a
                      href={youtubeWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cv-player-pill-btn hidden sm:inline-flex"
                      title="Watch on YouTube"
                      aria-label="Watch on YouTube"
                    >
                      <FaYoutube size={16} color="#FF0000" />
                      <span>YouTube</span>
                    </a>
                  )}

                  {/* Settings Icon */}
                  <button
                    onClick={() => setShowQualityMenu((v) => !v)}
                    className="cv-player-ctrl-btn cv-player-settings-btn"
                    aria-label="Settings"
                    title="Playback Settings"
                  >
                    <FiSettings size={18} />
                  </button>

                  {/* Quality Selector Pill */}
                  <div className="relative">
                    <button
                      onClick={() => setShowQualityMenu((v) => !v)}
                      className="cv-player-quality-pill"
                      aria-label="Video quality"
                      title="Video Quality"
                    >
                      <span>{qualityLabel}</span>
                      <FiChevronDown size={14} />
                    </button>
                    {showQualityMenu && (
                      <div
                        role="menu"
                        aria-label="Video quality options"
                        className="video-quality-menu"
                      >
                        {[
                          { label: 'Auto', value: 'default' },
                          { label: '360p (Data Saver)', value: 'medium' },
                          { label: '480p', value: 'large' },
                          { label: '720p HD', value: 'hd720' },
                          { label: '1080p FHD', value: 'hd1080' },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            role="menuitemradio"
                            aria-checked={quality === opt.value}
                            onClick={() => handleQualityChange(opt.value)}
                            className={`video-quality-option ${
                              quality === opt.value ? 'video-quality-option--active' : ''
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    onClick={toggleFullscreen}
                    className="cv-player-ctrl-btn"
                    aria-label="Fullscreen"
                    title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  >
                    {fullscreen ? <FiMinimize size={19} /> : <FiMaximize size={19} />}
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
