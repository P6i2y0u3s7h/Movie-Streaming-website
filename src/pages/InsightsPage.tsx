import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiClock,
  FiFilm,
  FiCompass,
  FiZap,
  FiPlay,
  FiAward,
  FiUser,
  FiChevronRight,
} from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import { getPosterUrl, getMovieDetails, getTVDetails } from '../services/tmdb';

// Cache for movie/show details so we don't spam TMDB API repeatedly
const detailsCache: Record<string, { genres: string[]; runtime: number }> = {};

// Fallback genre guesses based on keywords in title when TMDB is unavailable or mock titles
const guessGenresFromTitle = (title: string): string[] => {
  const t = title.toLowerCase();
  if (t.includes('spider-man') || t.includes('batman') || t.includes('avengers')) {
    return ['Action', 'Science Fiction', 'Adventure'];
  }
  if (
    t.includes('horror') ||
    t.includes('obsession') ||
    t.includes('haunt') ||
    t.includes('dead') ||
    t.includes('resident evil') ||
    t.includes('spider island')
  ) {
    return ['Horror', 'Thriller'];
  }
  if (t.includes('polygamist') || t.includes('drama') || t.includes('story') || t.includes('andy hardy')) {
    return ['Drama', 'Romance'];
  }
  if (t.includes('love') || t.includes('kiss') || t.includes('romance')) {
    return ['Romance', 'Comedy'];
  }
  if (t.includes('space') || t.includes('star') || t.includes('alien') || t.includes('science')) {
    return ['Science Fiction', 'Adventure'];
  }
  return ['Action', 'Drama'];
};

interface WeeklyPoint {
  day: string;
  shortDay: string;
  hours: number;
}

interface MonthlyPoint {
  week: string;
  hours: number;
}

const InsightsPage: React.FC = () => {
  const { activeProfile } = useProfile();
  const { currentUser } = useAuth();
  const { history: items } = useWatchHistory();
  const navigate = useNavigate();

  // Profile display name
  const profileName = activeProfile?.name || currentUser?.displayName || 'Piyush Kumar';

  // Hover states for chart tooltips
  const [hoveredWeeklyIndex, setHoveredWeeklyIndex] = useState<number | null>(null);
  const [hoveredMonthlyIndex, setHoveredMonthlyIndex] = useState<number | null>(null);

  // Genre map for all movies in history: { [cacheKey]: string[] }
  const [genreMap, setGenreMap] = useState<Record<string, string[]>>({});

  // Asynchronously fetch genre tags for history items from TMDB or local storage
  useEffect(() => {
    if (!items || items.length === 0) return;

    let isMounted = true;

    const fetchAllGenres = async () => {
      const newGenreMap: Record<string, string[]> = {};

      for (const item of items) {
        const cacheKey = `${item.mediaType}_${item.movieId}`;

        // Check in-memory cache
        if (detailsCache[cacheKey]) {
          newGenreMap[cacheKey] = detailsCache[cacheKey].genres;
          continue;
        }

        // Check localStorage cache
        try {
          const lsData = localStorage.getItem(`cv_details_${cacheKey}`);
          if (lsData) {
            const parsed = JSON.parse(lsData);
            detailsCache[cacheKey] = parsed;
            newGenreMap[cacheKey] = parsed.genres;
            continue;
          }
        } catch {
          // ignore
        }

        // Fetch from TMDB
        try {
          const fetcher = item.mediaType === 'tv' ? getTVDetails : getMovieDetails;
          const data = await fetcher(Number(item.movieId));
          if (data) {
            const genres = (data.genres || []).map((g) => g.name);
            const runtime = data.runtime || (item.mediaType === 'tv' ? 45 : 105);
            detailsCache[cacheKey] = { genres, runtime };
            newGenreMap[cacheKey] = genres;
            try {
              localStorage.setItem(`cv_details_${cacheKey}`, JSON.stringify({ genres, runtime }));
            } catch {
              // ignore quota
            }
          }
        } catch {
          // If TMDB lookup fails, use heuristic fallback
          const fallback = guessGenresFromTitle(item.title);
          newGenreMap[cacheKey] = fallback;
        }
      }

      if (isMounted) {
        setGenreMap((prev) => ({ ...prev, ...newGenreMap }));
      }
    };

    fetchAllGenres();

    return () => {
      isMounted = false;
    };
  }, [items]);

  // =========================================================================
  // DYNAMIC CALCULATIONS & ANALYTICS
  // =========================================================================

  // 1. Titles Watched
  const titlesWatched = items.length;

  // 2. Total Watch Time (in Hours)
  const totalWatchTimeHours = useMemo(() => {
    if (items.length === 0) return 0;
    let totalMinutes = 0;

    items.forEach((item) => {
      const cacheKey = `${item.mediaType}_${item.movieId}`;
      const defaultRuntime = item.mediaType === 'tv' ? 45 : 105;
      const runtime = detailsCache[cacheKey]?.runtime || defaultRuntime;
      // If progress is recorded, compute exact minutes; if 0% progress but in history, credit minimal 6 mins (0.1 hr)
      const progressPercent =
        typeof item.progress === 'number' && item.progress > 0
          ? item.progress
          : 6;
      totalMinutes += (progressPercent / 100) * runtime;
    });

    const hours = totalMinutes / 60;
    return Math.round(hours * 10) / 10; // e.g. 0.2 or 1.2
  }, [items]);

  // 3. Top Genres & Favorite Genre Calculation
  const { topGenres, favoriteGenre } = useMemo(() => {
    if (items.length === 0) {
      return { topGenres: [], favoriteGenre: 'None' };
    }

    const genreCounts: Record<string, number> = {};

    items.forEach((item) => {
      const cacheKey = `${item.mediaType}_${item.movieId}`;
      const genres = genreMap[cacheKey] || guessGenresFromTitle(item.title);
      genres.forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });

    const sorted = Object.entries(genreCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    if (sorted.length === 0) {
      return { topGenres: [], favoriteGenre: 'Horror' };
    }

    // Proportional bar width: highest count = 100%, others proportional
    const maxCount = sorted[0].count;
    const genresWithPercent = sorted.slice(0, 5).map((g) => ({
      ...g,
      percentage: Math.max(12, Math.min(100, Math.round((g.count / maxCount) * 100))),
    }));

    return {
      topGenres: genresWithPercent,
      favoriteGenre: sorted[0].name,
    };
  }, [items, genreMap]);

  // 4. Viewing Streak Calculation
  const viewingStreak = useMemo(() => {
    if (items.length === 0) return 0;

    const watchedDates = new Set<string>();
    items.forEach((item) => {
      if (item.watchedAt) {
        const d = new Date(item.watchedAt);
        if (!isNaN(d.getTime())) {
          watchedDates.add(d.toLocaleDateString('en-CA')); // YYYY-MM-DD
        }
      }
    });

    const todayStr = new Date().toLocaleDateString('en-CA');
    let streak = 0;
    const checkDate = new Date();

    // Check if watched today
    if (watchedDates.has(todayStr)) {
      while (watchedDates.has(checkDate.toLocaleDateString('en-CA'))) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      // If haven't watched today, check if watched yesterday
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toLocaleDateString('en-CA');
      if (watchedDates.has(yesterdayStr)) {
        checkDate.setDate(checkDate.getDate() - 1);
        while (watchedDates.has(checkDate.toLocaleDateString('en-CA'))) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        }
      }
    }

    return Math.max(streak, 1);
  }, [items]);

  // 5. Streaming Personality Determination
  const personality = useMemo(() => {
    if (items.length === 0) return 'Horror Fan';

    let weekendCount = 0;
    let nightCount = 0;
    let movieCount = 0;
    let tvCount = 0;

    items.forEach((item) => {
      if (item.mediaType === 'tv') tvCount++;
      else movieCount++;

      if (item.watchedAt) {
        const d = new Date(item.watchedAt);
        const day = d.getDay(); // 0 is Sun, 6 is Sat
        const hour = d.getHours();
        if (day === 0 || day === 6) weekendCount++;
        if (hour >= 22 || hour < 4) nightCount++;
      }
    });

    if (favoriteGenre?.toLowerCase() === 'horror') {
      return 'Horror Fan';
    }
    if (weekendCount >= items.length * 0.5) {
      return 'Weekend Binger';
    }
    if (nightCount >= items.length * 0.4) {
      return 'Night Owl';
    }
    if (tvCount > movieCount) {
      return 'Series Addict';
    }
    if (movieCount >= 3 && totalWatchTimeHours >= 2.0) {
      return 'Movie Marathoner';
    }
    return 'Horror Fan';
  }, [items, favoriteGenre, totalWatchTimeHours]);

  // Activity Overview Pill
  const activityPill = useMemo(() => {
    let movieCount = 0;
    let tvCount = 0;
    items.forEach((i) => {
      if (i.mediaType === 'tv') tvCount++;
      else movieCount++;
    });
    if (movieCount >= tvCount) return 'Movies Fan';
    return 'Series Addict';
  }, [items]);

  // 6. Weekly Watch Data (Mon - Sun)
  const weeklyData = useMemo<WeeklyPoint[]>(() => {
    const days = [
      { day: 'Monday', shortDay: 'Mon' },
      { day: 'Tuesday', shortDay: 'Tue' },
      { day: 'Wednesday', shortDay: 'Wed' },
      { day: 'Thursday', shortDay: 'Thu' },
      { day: 'Friday', shortDay: 'Fri' },
      { day: 'Saturday', shortDay: 'Sat' },
      { day: 'Sunday', shortDay: 'Sun' },
    ];
    const map: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };

    if (items.length > 0) {
      items.forEach((item) => {
        if (item.watchedAt) {
          const d = new Date(item.watchedAt);
          const jsDay = d.getDay();
          const shortDay = days[jsDay === 0 ? 6 : jsDay - 1].shortDay;
          const runtime = (item.mediaType === 'tv' ? 45 : 105) / 60;
          const prog =
            typeof item.progress === 'number' && item.progress > 0
              ? item.progress / 100
              : 0.1;
          map[shortDay] = (map[shortDay] || 0) + prog * runtime;
        }
      });
    }

    return days.map((d) => ({
      day: d.day,
      shortDay: d.shortDay,
      hours: Math.round(map[d.shortDay] * 10) / 10,
    }));
  }, [items]);

  // 7. Monthly Watch Data (Week 1 - Week 4)
  const monthlyData = useMemo<MonthlyPoint[]>(() => {
    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
    const map: Record<string, number> = {
      'Week 1': 0,
      'Week 2': 0,
      'Week 3': 0,
      'Week 4': 0,
    };

    if (items.length > 0) {
      items.forEach((item) => {
        if (item.watchedAt) {
          const d = new Date(item.watchedAt);
          const date = d.getDate();
          let weekKey = 'Week 1';
          if (date > 21) weekKey = 'Week 4';
          else if (date > 14) weekKey = 'Week 3';
          else if (date > 7) weekKey = 'Week 2';

          const runtime = (item.mediaType === 'tv' ? 45 : 105) / 60;
          const prog =
            typeof item.progress === 'number' && item.progress > 0
              ? item.progress / 100
              : 0.1;
          map[weekKey] = (map[weekKey] || 0) + prog * runtime;
        }
      });
    }

    return weeks.map((week) => ({
      week,
      hours: Math.round(map[week] * 10) / 10,
    }));
  }, [items]);

  // =========================================================================
  // SVG CHART PATH BUILDERS
  // =========================================================================
  // Optimized dimensions for 200–220px container with Y-axis room
  const width = 360;
  const height = 160;
  const paddingX = 42;
  const paddingY = 22;

  const buildChartPaths = (data: { label: string; value: number }[]) => {
    const values = data.map((d) => d.value);
    const maxVal = Math.max(...values, 4);

    const points = data.map((d, i) => {
      const x = paddingX + (i / (data.length - 1)) * (width - paddingX - 16);
      const y = height - paddingY - (d.value / maxVal) * (height - paddingY * 2);
      return { x, y, value: d.value, label: d.label };
    });

    if (points.length === 0) return { areaPath: '', linePath: '', points: [], maxVal: 4 };

    let linePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const mx = (p0.x + p1.x) / 2;
      linePath += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const baselineY = height - paddingY;
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`;

    return { areaPath, linePath, points, maxVal };
  };

  const weeklyChart = useMemo(() => {
    return buildChartPaths(weeklyData.map((d) => ({ label: d.shortDay, value: d.hours })));
  }, [weeklyData]);

  const monthlyChart = useMemo(() => {
    return buildChartPaths(monthlyData.map((d) => ({ label: d.week, value: d.hours })));
  }, [monthlyData]);

  return (
    <MainLayout>
      {/* =================================================================== */}
      {/* 1. OVERALL PAGE CONTAINER: max-w ~1440px, centered, px 32-48px     */}
      {/* =================================================================== */}
      <div className="insights-page-container">
        {/* ================================================================= */}
        {/* 2. HEADER: Title, Subtitle & Vertically Aligned Stats Pill        */}
        {/* ================================================================= */}
        <div className="insights-header">
          <div>
            <h1 className="insights-header__title">
              My Streaming Insights
            </h1>
            <p className="insights-header__subtitle">
              Your personalized watch habits and analytics.
            </p>
          </div>

          {/* Top-Right Player Stats Button */}
          <button
            onClick={() => navigate('/profiles')}
            className="insights-header__stats-pill group"
            title="Manage profile stats"
          >
            <div className="insights-header__avatar-badge">
              {profileName.charAt(0).toUpperCase() || <FiUser size={12} />}
            </div>
            <span>{profileName}'s Stats</span>
            <FiChevronRight
              size={14}
              className="text-neutral-400 group-hover:text-white group-hover:translate-x-0.5 transition-transform"
            />
          </button>
        </div>

        {/* ================================================================= */}
        {/* 3. STREAMING PERSONALITY CARD (Subtle purple/black gradient)      */}
        {/* ================================================================= */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="insights-personality-card"
        >
          {/* Subtle red/purple ambient radial glow */}
          <div className="absolute -top-12 -right-12 w-52 h-52 bg-gradient-to-br from-cv-red/15 via-purple-600/15 to-transparent rounded-full blur-2xl pointer-events-none" />

          {/* Card Header: Personality icon + title */}
          <div className="insights-personality-card__header">
            <div className="insights-personality-card__icon">
              <FiAward size={18} />
            </div>
            <h2 className="insights-personality-card__title">
              Streaming Personality
            </h2>
          </div>

          {/* Dynamic insight copy: 2 clean lines with proper line-height */}
          <div className="insights-personality-card__text">
            {items.length > 0 ? (
              <>
                <p>
                  You've unlocked the{' '}
                  <span className="text-white font-bold underline decoration-cv-red/70 underline-offset-4">
                    "{personality}"
                  </span>{' '}
                  status. You watched{' '}
                  <span className="text-white font-bold">{totalWatchTimeHours}</span> hours of
                  content. Your favorite genre is{' '}
                  <span className="text-white font-bold">{favoriteGenre}</span>.
                </p>
                <p className="mt-1">
                  Your current watch streak is{' '}
                  <span className="text-white font-bold">{viewingStreak}</span> {viewingStreak === 1 ? 'day' : 'days'}.
                </p>
              </>
            ) : (
              <p>
                Start watching movies and shows to unlock your personalized{' '}
                <span className="text-white font-semibold">Streaming Personality</span> and streak analytics.
              </p>
            )}
          </div>
        </motion.div>

        {/* ================================================================= */}
        {/* 4. STATISTICS CARDS: Vertical stack matching Target Reference     */}
        {/* ================================================================= */}
        <div className="insights-stats-grid">
          {/* Card 1: Titles Watched */}
          <div className="insights-stat-card">
            <div className="insights-stat-card__icon-box text-cv-red bg-cv-red/10">
              <FiFilm size={20} />
            </div>
            <div>
              <div className="insights-stat-card__label">Titles Watched</div>
              <div className="insights-stat-card__value">{titlesWatched}</div>
            </div>
          </div>

          {/* Card 2: Favorite Genre */}
          <div className="insights-stat-card">
            <div className="insights-stat-card__icon-box text-emerald-400 bg-emerald-500/10">
              <FiCompass size={20} />
            </div>
            <div>
              <div className="insights-stat-card__label">Favorite Genre</div>
              <div className="insights-stat-card__value">{favoriteGenre}</div>
            </div>
          </div>

          {/* Card 3: Total Watch Time */}
          <div className="insights-stat-card">
            <div className="insights-stat-card__icon-box text-blue-400 bg-blue-500/10">
              <FiClock size={20} />
            </div>
            <div>
              <div className="insights-stat-card__label">Total Watch Time</div>
              <div className="insights-stat-card__value">{totalWatchTimeHours} Hrs</div>
            </div>
          </div>

          {/* Card 4: Viewing Streak */}
          <div className="insights-stat-card">
            <div className="insights-stat-card__icon-box text-amber-400 bg-amber-500/10">
              <FiZap size={20} />
            </div>
            <div>
              <div className="insights-stat-card__label">Viewing Streak</div>
              <div className="insights-stat-card__value">
                {viewingStreak} {viewingStreak === 1 ? 'Day' : 'Days'}
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 5. MAIN CONTENT GRID: Activity Overview (70%) & Top Genres (30%) */}
        {/* ================================================================= */}
        <div className="insights-analytics-layout">
          {/* =============================================================== */}
          {/* Activity Overview Card                                          */}
          {/* =============================================================== */}
          <div className="insights-activity-card">
            {/* Header */}
            <div className="insights-activity-card__header">
              <h2 className="insights-activity-card__title">
                Activity Overview
              </h2>
              <span className="insights-activity-card__pill">
                {activityPill}
              </span>
            </div>

            {/* Two Chart Columns */}
            <div className="insights-charts-grid">
              {/* Chart A: Weekly (Hrs) */}
              <div className="insights-chart-container">
                <div className="insights-chart-container__header">
                  <span className="insights-chart-container__title">
                    Weekly (Hrs)
                  </span>
                  <span className="insights-chart-container__sub">Mon – Sun</span>
                </div>

                <div className="insights-chart-box">
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="w-full h-full overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="weeklyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E50914" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#E50914" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Y-axis Labels (4, 3, 2, 1, 0) matching target screenshot */}
                    <text x={18} y={paddingY + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">4</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.25 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">3</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.5 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">2</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.75 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">1</text>
                    <text x={18} y={height - paddingY + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">0</text>

                    {/* Thin dashed horizontal grid lines */}
                    <line
                      x1={paddingX}
                      y1={paddingY}
                      x2={width - 16}
                      y2={paddingY}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.25}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.25}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.5}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.5}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.75}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.75}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={height - paddingY}
                      x2={width - 16}
                      y2={height - paddingY}
                      stroke="rgba(255,255,255,0.12)"
                    />

                    {/* Area fill */}
                    {weeklyChart.areaPath && (
                      <path d={weeklyChart.areaPath} fill="url(#weeklyAreaGrad)" />
                    )}

                    {/* Line stroke */}
                    {weeklyChart.linePath && (
                      <path
                        d={weeklyChart.linePath}
                        fill="none"
                        stroke="#E50914"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Active vertical dashed guideline on hover */}
                    {hoveredWeeklyIndex !== null && weeklyChart.points[hoveredWeeklyIndex] && (
                      <line
                        x1={weeklyChart.points[hoveredWeeklyIndex].x}
                        y1={paddingY}
                        x2={weeklyChart.points[hoveredWeeklyIndex].x}
                        y2={height - paddingY}
                        stroke="rgba(255, 255, 255, 0.3)"
                        strokeDasharray="2 2"
                      />
                    )}

                    {/* White circular data points */}
                    {weeklyChart.points.map((pt, idx) => {
                      const isHovered = hoveredWeeklyIndex === idx;
                      return (
                        <g key={pt.label}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 5 : 3.5}
                            fill="#ffffff"
                            stroke="#E50914"
                            strokeWidth={isHovered ? 2.5 : 2}
                            className="cursor-pointer transition-all duration-150"
                          />
                          {/* X-axis label */}
                          <text
                            x={pt.x}
                            y={height - 5}
                            textAnchor="middle"
                            fill={isHovered ? '#ffffff' : 'rgba(255,255,255,0.45)'}
                            fontSize="10"
                            fontWeight={isHovered ? '600' : '400'}
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* Full-height column hover trigger zones */}
                    {weeklyChart.points.map((pt, idx) => {
                      const colWidth = (width - paddingX - 16) / (weeklyChart.points.length - 1);
                      const leftX = Math.max(0, pt.x - colWidth / 2);
                      return (
                        <rect
                          key={`col-wk-${idx}`}
                          x={leftX}
                          y={0}
                          width={colWidth}
                          height={height}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredWeeklyIndex(idx)}
                          onMouseLeave={() => setHoveredWeeklyIndex(null)}
                        />
                      );
                    })}
                  </svg>

                  {/* Interactive tooltip */}
                  {hoveredWeeklyIndex !== null && weeklyChart.points[hoveredWeeklyIndex] && (
                    <div
                      className="absolute pointer-events-none z-30 bg-[#161622] border border-white/20 rounded-lg px-2.5 py-1 text-center shadow-2xl transition-all -translate-x-1/2"
                      style={{
                        left: `${(weeklyChart.points[hoveredWeeklyIndex].x / width) * 100}%`,
                        top: '10px',
                      }}
                    >
                      <p className="text-[11px] font-semibold text-white">
                        {weeklyData[hoveredWeeklyIndex]?.day || weeklyChart.points[hoveredWeeklyIndex].label}
                      </p>
                      <p className="text-[10px] text-cv-red font-bold">
                        hours : {weeklyChart.points[hoveredWeeklyIndex].value}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Chart B: Monthly (Hrs) */}
              <div className="insights-chart-container">
                <div className="insights-chart-container__header">
                  <span className="insights-chart-container__title">
                    Monthly (Hrs)
                  </span>
                  <span className="insights-chart-container__sub">Week 1 – 4</span>
                </div>

                <div className="insights-chart-box">
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    className="w-full h-full overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="monthlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E50914" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#E50914" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Y-axis Labels (4, 3, 2, 1, 0) */}
                    <text x={18} y={paddingY + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">4</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.25 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">3</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.5 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">2</text>
                    <text x={18} y={paddingY + (height - paddingY * 2) * 0.75 + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">1</text>
                    <text x={18} y={height - paddingY + 3} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="9">0</text>

                    {/* Thin dashed horizontal grid lines */}
                    <line
                      x1={paddingX}
                      y1={paddingY}
                      x2={width - 16}
                      y2={paddingY}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.25}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.25}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.5}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.5}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={paddingY + (height - paddingY * 2) * 0.75}
                      x2={width - 16}
                      y2={paddingY + (height - paddingY * 2) * 0.75}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1={paddingX}
                      y1={height - paddingY}
                      x2={width - 16}
                      y2={height - paddingY}
                      stroke="rgba(255,255,255,0.12)"
                    />

                    {/* Area fill */}
                    {monthlyChart.areaPath && (
                      <path d={monthlyChart.areaPath} fill="url(#monthlyAreaGrad)" />
                    )}

                    {/* Line stroke */}
                    {monthlyChart.linePath && (
                      <path
                        d={monthlyChart.linePath}
                        fill="none"
                        stroke="#E50914"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Active vertical dashed guideline on hover */}
                    {hoveredMonthlyIndex !== null && monthlyChart.points[hoveredMonthlyIndex] && (
                      <line
                        x1={monthlyChart.points[hoveredMonthlyIndex].x}
                        y1={paddingY}
                        x2={monthlyChart.points[hoveredMonthlyIndex].x}
                        y2={height - paddingY}
                        stroke="rgba(255, 255, 255, 0.3)"
                        strokeDasharray="2 2"
                      />
                    )}

                    {/* White circular data points */}
                    {monthlyChart.points.map((pt, idx) => {
                      const isHovered = hoveredMonthlyIndex === idx;
                      return (
                        <g key={pt.label}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 5 : 3.5}
                            fill="#ffffff"
                            stroke="#E50914"
                            strokeWidth={isHovered ? 2.5 : 2}
                            className="cursor-pointer transition-all duration-150"
                          />
                          {/* X-axis label */}
                          <text
                            x={pt.x}
                            y={height - 5}
                            textAnchor="middle"
                            fill={isHovered ? '#ffffff' : 'rgba(255,255,255,0.45)'}
                            fontSize="10"
                            fontWeight={isHovered ? '600' : '400'}
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* Full-height column hover trigger zones */}
                    {monthlyChart.points.map((pt, idx) => {
                      const colWidth = (width - paddingX - 16) / (monthlyChart.points.length - 1);
                      const leftX = Math.max(0, pt.x - colWidth / 2);
                      return (
                        <rect
                          key={`col-mo-${idx}`}
                          x={leftX}
                          y={0}
                          width={colWidth}
                          height={height}
                          fill="transparent"
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredMonthlyIndex(idx)}
                          onMouseLeave={() => setHoveredMonthlyIndex(null)}
                        />
                      );
                    })}
                  </svg>

                  {/* Interactive tooltip matching reference: Week 4 / hours : 0 */}
                  {hoveredMonthlyIndex !== null && monthlyChart.points[hoveredMonthlyIndex] && (
                    <div
                      className="absolute pointer-events-none z-30 bg-[#161622] border border-white/20 rounded-lg px-2.5 py-1 text-center shadow-2xl transition-all -translate-x-1/2"
                      style={{
                        left: `${(monthlyChart.points[hoveredMonthlyIndex].x / width) * 100}%`,
                        top: '10px',
                      }}
                    >
                      <p className="text-[11px] font-semibold text-white">
                        {monthlyChart.points[hoveredMonthlyIndex].label}
                      </p>
                      <p className="text-[10px] text-cv-red font-bold">
                        hours : {monthlyChart.points[hoveredMonthlyIndex].value}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* =============================================================== */}
          {/* Top Genres Card (Padding 20px, Self-contained, No stretch)       */}
          {/* =============================================================== */}
          <div className="insights-genres-card">
            <div>
              <h2 className="insights-genres-card__title">
                Top Genres
              </h2>

              {topGenres.length > 0 ? (
                <div className="flex flex-col">
                  {topGenres.map((genre) => (
                    <div key={genre.name} className="insights-genre-row">
                      {/* Genre name on left, count on right */}
                      <div className="insights-genre-row__info">
                        <span className="insights-genre-row__name">{genre.name}</span>
                        <span className="insights-genre-row__count">
                          {genre.count} {genre.count === 1 ? 'title' : 'titles'}
                        </span>
                      </div>
                      {/* Proportional progress bar */}
                      <div className="insights-genre-bar-track">
                        <div
                          className="insights-genre-bar-fill"
                          style={{ width: `${genre.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-neutral-500 text-xs">
                  <p>No genre data available yet.</p>
                  <p className="text-[11px] text-neutral-600 mt-1">Start watching to view top genres.</p>
                </div>
              )}
            </div>

            {/* Bottom metadata footer & View Full History */}
            <div className="insights-genres-footer">
              <div className="insights-genres-footer__meta">
                <span>Based on your watch history</span>
                <span className="text-cv-red font-semibold">{topGenres.length} Categories</span>
              </div>
              <button
                onClick={() => navigate('/watch-history')}
                className="insights-genres-footer__link group"
              >
                <span>View Full History</span>
                <FiChevronRight
                  size={13}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 6. RECENTLY WATCHED SECTION (Margin-top: 28px below Analytics)    */}
        {/* ================================================================= */}
        <div className="insights-recent-section">
          <h2 className="insights-recent-title">
            Recently Watched
          </h2>

          {items.length > 0 ? (
            <div className="insights-recent-grid">
              {items.slice(0, 5).map((item) => (
                <div
                  key={`${item.mediaType}_${item.movieId}`}
                  onClick={() => navigate(`/watch/${item.mediaType}/${item.movieId}`)}
                  className="insights-recent-card group"
                >
                  {/* Poster wrapper with exact aspect 2/3 */}
                  <div className="insights-recent-poster-wrap">
                    <img
                      src={getPosterUrl(item.poster_path)}
                      alt={item.title}
                      loading="lazy"
                    />

                    {/* Subtle play button overlay on hover */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-cv-red text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
                        <FiPlay size={16} className="translate-x-0.5" />
                      </div>
                    </div>

                    {/* Watch progress bar at bottom of poster */}
                    <div className="insights-recent-progress-bar">
                      <div
                        className="insights-recent-progress-fill"
                        style={{ width: `${Math.max(item.progress || 0, 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Dark metadata footer */}
                  <div className="insights-recent-meta">
                    <h3 className="insights-recent-meta__title">
                      {item.title}
                    </h3>
                    <div className="insights-recent-meta__info">
                      <span>{Math.round(item.progress || 0)}% watched</span>
                      <span className="font-bold tracking-wider uppercase text-neutral-500">
                        {item.mediaType ? item.mediaType.toUpperCase() : 'MOVIE'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#12121c] border border-white/[0.08] rounded-[18px] p-8 sm:p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-white/[0.06] text-white/40 flex items-center justify-center mx-auto mb-3">
                <FiFilm size={22} />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white mb-1">
                No Watch History Recorded Yet
              </h3>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto mb-4">
                Explore movies and shows. As you stream, your personal insights and recently watched
                titles will automatically show up here.
              </p>
              <button
                onClick={() => navigate('/movies')}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm"
              >
                <FiPlay size={14} />
                <span>Explore Movies</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default InsightsPage;
