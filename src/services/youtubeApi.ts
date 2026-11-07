/**
 * YouTube IFrame Player API Helper
 * Provides singleton script loading, origin verification, and player lifecycle management.
 */

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;

/**
 * Loads the YouTube IFrame Player API script once and only once across the application.
 * Prevents duplicate script tags and race conditions.
 */
export const loadYouTubeAPI = (): Promise<void> => {
  if (typeof window === 'undefined') return Promise.resolve();

  // If already available on window, resolve immediately
  if (window.YT && window.YT.Player) {
    return Promise.resolve();
  }

  // Return existing pending promise to prevent duplicate loading
  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<void>((resolve) => {
    // Check if script tag was already added elsewhere in the DOM
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (existingScript && window.YT && window.YT.Player) {
      resolve();
      return;
    }

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') {
        try {
          previousCallback();
        } catch {
          // ignore previous callback errors
        }
      }
      resolve();
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiPromise;
};

export interface YouTubePlayerOptions {
  autoplay?: boolean;
  controls?: boolean;
  muted?: boolean;
  onReady?: (player: any) => void;
  onStateChange?: (event: { data: number; target: any }) => void;
  onError?: (event: { data: number; target: any }) => void;
}

/**
 * Initializes a YouTube player with explicit host and origin configuration,
 * preventing postMessage target origin mismatch errors.
 */
export const initYouTubePlayer = async (
  container: HTMLElement | string,
  videoId: string,
  options: YouTubePlayerOptions = {}
): Promise<any> => {
  await loadYouTubeAPI();

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return new window.YT.Player(container, {
    videoId,
    host: 'https://www.youtube-nocookie.com',
    playerVars: {
      autoplay: options.autoplay ? 1 : 0,
      controls: options.controls ? 1 : 0,
      enablejsapi: 1,
      origin,
      widget_referrer: origin,
      rel: 0,
      modestbranding: 1,
      playsinline: 1,
      fs: 1,
      mute: options.muted ? 1 : 0,
    },
    events: {
      onReady: (event: any) => {
        if (options.onReady) {
          options.onReady(event.target);
        }
      },
      onStateChange: (event: any) => {
        if (options.onStateChange) {
          options.onStateChange(event);
        }
      },
      onError: (event: any) => {
        if (options.onError) {
          options.onError(event);
        }
      },
    },
  });
};
