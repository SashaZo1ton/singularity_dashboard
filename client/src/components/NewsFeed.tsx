import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { useSession } from "@/hooks/useSession";
import { trpc } from "@/lib/trpc";
import { getFeedConnectionState } from "@/lib/feedConnection";
import {
  getSourceName,
  TIER_LABELS,
  type SourceTier,
} from "@shared/newsSources";
import { FILTERABLE_CATEGORIES } from "@shared/categories";
import {
  numberBetween,
  oneOf,
  STORAGE_KEYS,
  usePersistentState,
} from "@/hooks/usePersistentState";
import {
  RefreshCw,
  ExternalLink,
  Database,
  Wifi,
  WifiOff,
  Clock,
  ArrowUpDown,
  SlidersHorizontal,
  TrendingUp,
  Calendar,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";

type TimeRange = "1h" | "24h" | "7d";
const TIME_RANGE_HOURS: Record<TimeRange, number> = {
  "1h": 1,
  "24h": 24,
  "7d": 168,
};

type FilterType =
  | "all"
  | "ai"
  | "quantum"
  | "robotics"
  | "fusion"
  | "compute"
  | "cybersecurity";

interface NewsArticle {
  id: number;
  sourceId: string;
  source: string;
  category: string;
  title: string;
  summary: string | null;
  url: string;
  author: string | null;
  publishedAt: Date | null;
  imageUrl: string | null;
  isFeatured: boolean;
  fetchedAt: Date;
  relevanceScore?: number;
  aiSummary?: string | null;
  llmEnriched?: boolean;
  sourceTier?: number;
}

/**
 * Tier badge styling. Labels and tier assignment come from the shared source
 * registry so the badge cannot disagree with what the server stored.
 */
const TIER_STYLES: Record<SourceTier, string> = {
  1: "text-emerald-400/80 border-emerald-400/30",
  2: "text-cyan-400/70 border-cyan-400/25",
  3: "text-cyan-500/40 border-cyan-500/15",
  4: "text-cyan-500/25 border-cyan-500/10",
};

/** Narrows an arbitrary stored tier to the 1-2 range worth badging. */
function isHighTier(tier: number | undefined): tier is 1 | 2 {
  return tier === 1 || tier === 2;
}

const FALLBACK_DATA: NewsArticle[] = [
  {
    id: 1,
    sourceId: "fallback-1",
    source: "arxiv",
    category: "ai",
    title: "Scaling Laws for Neural Language Models",
    summary:
      "We investigate scaling laws for language model performance on the cross-entropy loss.",
    url: "https://arxiv.org/abs/2001.08361",
    author: "OpenAI Research",
    publishedAt: new Date("2025-01-15"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
  {
    id: 2,
    sourceId: "fallback-2",
    source: "nature",
    category: "quantum",
    title: "Quantum Error Correction Breakthrough",
    summary:
      "New techniques for quantum error correction demonstrate significant improvements.",
    url: "https://nature.com/articles/quantum-2025",
    author: "Google Quantum AI",
    publishedAt: new Date("2025-01-10"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
  {
    id: 3,
    sourceId: "fallback-3",
    source: "ieee",
    category: "robotics",
    title: "Humanoid Robots Enter Mass Production",
    summary:
      "Boston Dynamics and Tesla announce major milestones in humanoid robot manufacturing.",
    url: "https://spectrum.ieee.org/humanoid-robots-2025",
    author: "IEEE Spectrum",
    publishedAt: new Date("2025-01-08"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
  {
    id: 4,
    sourceId: "fallback-4",
    source: "science",
    category: "fusion",
    title: "ITER Achieves First Plasma Milestone",
    summary:
      "The international fusion project reaches a critical milestone toward sustained fusion energy.",
    url: "https://science.org/fusion-2025",
    author: "Science Magazine",
    publishedAt: new Date("2025-01-05"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
  {
    id: 5,
    sourceId: "fallback-5",
    source: "techcrunch",
    category: "compute",
    title: "NVIDIA Unveils Next-Gen AI Accelerator",
    summary:
      "New Blackwell Ultra architecture delivers 4x performance for LLM training.",
    url: "https://techcrunch.com/nvidia-2025",
    author: "TechCrunch",
    publishedAt: new Date("2025-01-03"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
];

const CATEGORY_DOT: Record<string, string> = {
  ai: "bg-purple-400",
  quantum: "bg-blue-400",
  robotics: "bg-orange-400",
  fusion: "bg-yellow-400",
  compute: "bg-green-400",
  cybersecurity: "bg-red-400",
};

// Duration in ms for the "new" highlight animation
const NEW_ARTICLE_HIGHLIGHT_MS = 4000;

export function NewsFeed() {
  // Filter choices survive a reload: re-picking category, range and threshold
  // on every visit was the most repetitive thing about using the feed.
  const [activeFilter, setActiveFilter] = usePersistentState<FilterType>(
    STORAGE_KEYS.newsCategory,
    "all",
    oneOf(["all", ...FILTERABLE_CATEGORIES] as const)
  );
  const [timeRange, setTimeRange] = usePersistentState<TimeRange>(
    STORAGE_KEYS.newsTimeRange,
    "7d",
    oneOf(["1h", "24h", "7d"] as const)
  );
  const [sortBy, setSortBy] = usePersistentState<"date" | "relevance">(
    STORAGE_KEYS.newsSortBy,
    "date",
    oneOf(["date", "relevance"] as const)
  );
  const [minRelevance, setMinRelevance] = usePersistentState<number>(
    STORAGE_KEYS.newsMinRelevance,
    0,
    numberBetween(0, 100)
  );
  const [showFilters, setShowFilters] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [newArticleIds, setNewArticleIds] = useState<Set<number>>(new Set());
  // listKey increments on every filter/sort change to force remount + stagger animation
  const [listKey, setListKey] = useState(0);
  // listPhase: 'entering' = fade-in after data arrives, 'exiting' = fade-out before change
  const [listPhase, setListPhase] = useState<"entering" | "exiting" | "idle">(
    "idle"
  );
  const { isOwner, isAuthenticated } = useSession();
  const prevArticleIdsRef = useRef<Set<number>>(new Set());
  const isFirstLoadRef = useRef(true);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { playClickSound, playHoverSound } = useAudioEngine();

  const {
    data: articles,
    isLoading,
    error,
    refetch,
  } = trpc.news.list.useQuery(
    {
      category: activeFilter,
      limit: 20,
      hoursAgo: TIME_RANGE_HOURS[timeRange],
      sortBy,
      minRelevance,
    },
    { refetchInterval: 3 * 60 * 1000, staleTime: 60 * 1000 }
  );

  const { data: stats } = trpc.news.stats.useQuery(undefined, {
    refetchInterval: 10 * 60 * 1000,
  });

  const utils = trpc.useUtils();
  const { data: bookmarkIds = [] } = trpc.bookmarks.ids.useQuery(undefined, {
    // IDs keep bookmark icons in sync; full cards load only when Saved is open.
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
  const { data: savedArticles = [], isLoading: isSavedLoading } =
    trpc.bookmarks.list.useQuery(
      { limit: 100 },
      { enabled: isAuthenticated && showSaved, staleTime: 60 * 1000 }
    );

  const bookmarkedIds = useMemo(() => new Set(bookmarkIds), [bookmarkIds]);
  const addBookmarkMutation = trpc.bookmarks.add.useMutation({
    onSuccess: () => {
      utils.bookmarks.ids.invalidate();
      utils.bookmarks.list.invalidate();
    },
  });
  const removeBookmarkMutation = trpc.bookmarks.remove.useMutation({
    onSuccess: () => {
      utils.bookmarks.ids.invalidate();
      utils.bookmarks.list.invalidate();
    },
  });

  const refreshMutation = trpc.news.refresh.useMutation({
    onSuccess: () => {
      refetch();
      setIsRefreshing(false);
    },
    onError: () => {
      setIsRefreshing(false);
    },
  });

  // Detect new articles on data change
  const detectNewArticles = useCallback((currentArticles: NewsArticle[]) => {
    const currentIds = new Set(currentArticles.map(a => a.id));

    // Skip animation on first load
    if (isFirstLoadRef.current) {
      isFirstLoadRef.current = false;
      prevArticleIdsRef.current = currentIds;
      return;
    }

    const prevIds = prevArticleIdsRef.current;
    const freshIds = new Set<number>();

    currentIds.forEach(id => {
      if (!prevIds.has(id)) {
        freshIds.add(id);
      }
    });

    if (freshIds.size > 0) {
      setNewArticleIds(freshIds);
      // Clear highlight after animation completes
      setTimeout(() => {
        setNewArticleIds(new Set());
      }, NEW_ARTICLE_HIGHLIGHT_MS);
    }

    prevArticleIdsRef.current = currentIds;
  }, []);

  useEffect(() => {
    if (articles && articles.length > 0) {
      detectNewArticles(articles as NewsArticle[]);
    }
  }, [articles, detectNewArticles]);

  // On filter/sort change: trigger exit animation, then bump listKey to remount list
  useEffect(() => {
    isFirstLoadRef.current = true;
    prevArticleIdsRef.current = new Set();

    // Cancel any pending exit timer
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);

    const transitionStartTimer = window.setTimeout(() => {
      setListPhase("exiting");
      exitTimerRef.current = setTimeout(() => {
        setListKey(k => k + 1);
        setListPhase("entering");
        exitTimerRef.current = setTimeout(() => setListPhase("idle"), 400);
      }, 180);
    }, 0);

    return () => {
      clearTimeout(transitionStartTimer);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [activeFilter, timeRange, sortBy, minRelevance, showSaved]);

  const handleTimeRangeChange = (range: TimeRange) => {
    if (range === timeRange) return;
    playClickSound();
    setTimeRange(range);
  };

  /**
   * Refresh means two different things depending on who is asking.
   *
   * For a visitor it re-reads the database — the server already re-crawls every
   * 60 minutes, so a visitor-triggered crawl bought nothing and let anyone spin
   * up 28 outbound feed requests on demand. For the owner it kicks off a real
   * crawl.
   */
  const handleRefresh = async () => {
    playClickSound();
    setIsRefreshing(true);

    if (isOwner) {
      refreshMutation.mutate();
      return;
    }

    await refetch();
    setIsRefreshing(false);
  };

  const handleFilterChange = (filter: FilterType) => {
    if (filter === activeFilter && !showSaved) return;
    playClickSound();
    setShowSaved(false);
    setActiveFilter(filter);
  };

  const handleSavedToggle = () => {
    if (!isAuthenticated) return;
    playClickSound();
    setShowSaved(value => !value);
  };

  const handleSortChange = (sort: "date" | "relevance") => {
    if (sort === sortBy) return;
    playClickSound();
    setSortBy(sort);
  };

  const handleMinRelevanceChange = (value: number) => {
    setMinRelevance(value);
  };

  const displayArticles = showSaved
    ? savedArticles
    : articles && articles.length > 0
      ? articles
      : error
        ? FALLBACK_DATA
        : [];
  const isListLoading = showSaved ? isSavedLoading : isLoading;
  const connectionState = getFeedConnectionState({
    isLoading,
    hasData: articles !== undefined,
    hasError: Boolean(error),
  });

  const formatTimeAgo = (date: Date | string | null) => {
    if (!date) return "";
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h`;
    const diffDays = Math.floor(diffHrs / 24);
    return `${diffDays}d`;
  };

  const formatSource = (source: string) => getSourceName(source);

  return (
    <div className="p-3 sm:p-4 h-full flex flex-col relative overflow-hidden">
      {/* Header: status + refresh */}
      <div className="flex items-center justify-between mb-2">
        <div
          className="flex items-center gap-1.5 text-[8px] sm:text-[9px] text-cyan-500/50"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          {connectionState === "live" ? (
            <div className="relative">
              <Wifi size={9} className="text-green-400" />
              <div className="absolute inset-0 bg-green-400/20 blur-sm rounded-full" />
            </div>
          ) : connectionState === "loading" ? (
            <Database size={9} className="text-cyan-400/70 animate-pulse" />
          ) : (
            <WifiOff size={9} className="text-red-400" />
          )}
          <span>
            {connectionState === "live"
              ? "LIVE"
              : connectionState === "loading"
                ? "SYNCING"
                : "OFFLINE"}
          </span>
          {stats && stats.total > 0 && (
            <span className="text-cyan-500/25">• {stats.total}</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {/* Sort toggle: DATE / RELEVANCE */}
          <div className="flex items-center gap-0.5">
            <ArrowUpDown size={7} className="text-cyan-500/25 mr-0.5" />
            {(["date", "relevance"] as const).map(s => (
              <button
                key={s}
                onClick={() => handleSortChange(s)}
                onMouseEnter={playHoverSound}
                className={`px-1.5 py-px text-[6px] sm:text-[7px] border transition-all uppercase tracking-wider ${
                  sortBy === s
                    ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
                    : "border-cyan-500/8 text-cyan-500/25 hover:border-cyan-400/20 hover:text-cyan-400/50"
                }`}
                style={{ fontFamily: "Share Tech Mono, monospace" }}
                title={
                  s === "date"
                    ? "Sort by publish date"
                    : "Sort by AI relevance score"
                }
              >
                {s === "date" ? (
                  <Calendar size={7} className="inline" />
                ) : (
                  <TrendingUp size={7} className="inline" />
                )}
                <span className="ml-0.5">{s === "date" ? "DATE" : "REL"}</span>
              </button>
            ))}
          </div>

          {/* Relevance filter toggle */}
          <button
            onClick={() => {
              playClickSound();
              setShowFilters(f => !f);
            }}
            onMouseEnter={playHoverSound}
            className={`p-1 rounded transition-colors ${
              showFilters || minRelevance > 0
                ? "text-cyan-300 bg-cyan-500/15"
                : "text-cyan-500/40 hover:bg-cyan-500/10"
            }`}
            title="Relevance filter"
          >
            <SlidersHorizontal size={9} />
          </button>

          {/* Time range selector */}
          <div className="flex items-center gap-0.5">
            <Clock size={8} className="text-cyan-500/30 mr-0.5" />
            {(["1h", "24h", "7d"] as TimeRange[]).map(range => (
              <button
                key={range}
                onClick={() => handleTimeRangeChange(range)}
                onMouseEnter={playHoverSound}
                className={`px-1.5 py-px text-[6px] sm:text-[7px] border transition-all uppercase tracking-wider ${
                  timeRange === range
                    ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
                    : "border-cyan-500/8 text-cyan-500/25 hover:border-cyan-400/20 hover:text-cyan-400/50"
                }`}
                style={{ fontFamily: "Share Tech Mono, monospace" }}
              >
                {range}
              </button>
            ))}
          </div>
          <button
            onClick={handleRefresh}
            onMouseEnter={playHoverSound}
            disabled={isRefreshing || refreshMutation.isPending}
            className="p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50 text-cyan-500/40"
            title="Refresh"
          >
            <RefreshCw
              size={10}
              className={
                isRefreshing || refreshMutation.isPending ? "animate-spin" : ""
              }
            />
          </button>
        </div>
      </div>

      {/* Relevance filter panel — collapsible */}
      {showFilters && (
        <div
          className="mb-2 px-1 py-2 border border-cyan-500/15 rounded news-filter-panel"
          style={{ background: "rgba(0,20,40,0.6)" }}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="text-[7px] text-cyan-400/60 tracking-[0.15em] uppercase"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              Min Relevance Score
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[8px] font-bold font-mono ${
                  minRelevance >= 80
                    ? "text-emerald-400"
                    : minRelevance >= 60
                      ? "text-cyan-300"
                      : minRelevance >= 40
                        ? "text-amber-400/80"
                        : "text-cyan-500/50"
                }`}
              >
                {minRelevance > 0 ? `≥${minRelevance}` : "ALL"}
              </span>
              {minRelevance > 0 && (
                <button
                  onClick={() => {
                    playClickSound();
                    setMinRelevance(0);
                  }}
                  className="text-[6px] text-cyan-500/40 hover:text-cyan-300 border border-cyan-500/20 px-1 py-px"
                  style={{ fontFamily: "Share Tech Mono, monospace" }}
                >
                  RESET
                </button>
              )}
            </div>
          </div>
          {/* Preset threshold buttons */}
          <div className="flex gap-1 mb-2">
            {[0, 40, 60, 75, 90].map(val => (
              <button
                key={val}
                onClick={() => {
                  playClickSound();
                  handleMinRelevanceChange(val);
                }}
                onMouseEnter={playHoverSound}
                className={`flex-1 py-0.5 text-[6px] border transition-all uppercase tracking-wider ${
                  minRelevance === val
                    ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
                    : "border-cyan-500/10 text-cyan-500/30 hover:border-cyan-400/25 hover:text-cyan-400/60"
                }`}
                style={{ fontFamily: "Share Tech Mono, monospace" }}
                title={
                  val === 0
                    ? "All articles"
                    : val === 40
                      ? "Somewhat relevant"
                      : val === 60
                        ? "Relevant"
                        : val === 75
                          ? "High relevance"
                          : "Breakthroughs only"
                }
              >
                {val === 0
                  ? "ALL"
                  : val === 40
                    ? "40+"
                    : val === 60
                      ? "60+"
                      : val === 75
                        ? "75+"
                        : "90+"}
              </button>
            ))}
          </div>
          {/* Continuous slider */}
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={minRelevance}
            onChange={e => handleMinRelevanceChange(Number(e.target.value))}
            className="w-full h-1 appearance-none cursor-pointer volume-slider"
            style={{ accentColor: "rgba(0,240,255,0.7)" }}
          />
          <div className="flex justify-between mt-0.5">
            <span
              className="text-[5px] text-cyan-500/20"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              0 — all
            </span>
            <span
              className="text-[5px] text-cyan-500/20"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              50 — relevant
            </span>
            <span
              className="text-[5px] text-cyan-500/20"
              style={{ fontFamily: "Share Tech Mono, monospace" }}
            >
              90+ — breakthroughs
            </span>
          </div>
        </div>
      )}

      {/* Filter tabs. Taxonomy comes from @shared/categories rather than a
          hand-written list, so the feed cannot drift from the database enum. */}
      {/* Wraps instead of scrolling. It was an `overflow-x-auto no-scrollbar`
          row, so on a phone the last filter was cut mid-word with no scrollbar
          and no other affordance to say the row continued — the Cybersecurity
          filter was effectively undiscoverable. The chips fit one line on a
          desktop panel anyway, so wrapping costs nothing there. */}
      <div className="flex flex-wrap gap-1 mb-2.5 border-b border-cyan-500/10 pb-2">
        {(["all", ...FILTERABLE_CATEGORIES] as FilterType[]).map(filter => {
          // Cybersecurity is tracked in the feed but deliberately excluded from
          // the index — it has no agreed quantitative threshold. Marking it here
          // is the only place a reader would otherwise assume it counts.
          const notIndexed = filter === "cybersecurity";

          return (
            <button
              key={filter}
              onClick={() => handleFilterChange(filter)}
              onMouseEnter={playHoverSound}
              title={
                notIndexed
                  ? "Tracked in the feed, but not part of the Singularity Readiness Index — there is no agreed quantitative threshold for it."
                  : undefined
              }
              className={`px-2 py-0.5 text-[7px] sm:text-[8px] border transition-all whitespace-nowrap uppercase tracking-wider ${
                !showSaved && activeFilter === filter
                  ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-300"
                  : "border-cyan-500/8 text-cyan-500/25 hover:border-cyan-400/20 hover:text-cyan-400/50"
              }`}
              style={{ fontFamily: "Space Grotesk, sans-serif" }}
            >
              {filter}
              {notIndexed && (
                <span className="ml-0.5 text-cyan-500/30 normal-case">*</span>
              )}
            </button>
          );
        })}
        {isAuthenticated && (
          <button
            type="button"
            onClick={handleSavedToggle}
            onMouseEnter={playHoverSound}
            className={`px-2 py-0.5 text-[7px] sm:text-[8px] border transition-all whitespace-nowrap uppercase tracking-wider ${
              showSaved
                ? "border-cyan-300/55 bg-cyan-500/15 text-cyan-100"
                : "border-cyan-500/8 text-cyan-500/25 hover:border-cyan-400/20 hover:text-cyan-400/50"
            }`}
            style={{ fontFamily: "Space Grotesk, sans-serif" }}
            title="Сохранённые статьи"
          >
            SAVED{bookmarkIds.length > 0 ? ` · ${bookmarkIds.length}` : ""}
          </button>
        )}
      </div>

      {activeFilter === "cybersecurity" && (
        <p
          className="-mt-1.5 mb-2 text-[6px] sm:text-[7px] text-cyan-500/35 tracking-[0.1em]"
          style={{ fontFamily: "Share Tech Mono, monospace" }}
        >
          * Reported but not counted in the index — no agreed threshold exists.
        </p>
      )}

      {/* Single clean list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {isListLoading ? (
          /* Skeleton placeholders while loading */
          <div className="space-y-0 pt-1">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 py-2 px-1.5 border-b border-cyan-500/6"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="news-skeleton w-1.5 h-1.5 rounded-full mt-[5px] flex-shrink-0" />
                <div className="flex-1 min-w-0 space-y-1">
                  <div
                    className="news-skeleton h-2 w-full rounded"
                    style={{ animationDelay: `${i * 80 + 40}ms` }}
                  />
                  <div
                    className="news-skeleton h-2 w-3/4 rounded"
                    style={{ animationDelay: `${i * 80 + 80}ms` }}
                  />
                  <div className="flex gap-2 mt-0.5">
                    <div className="news-skeleton h-1.5 w-10 rounded" />
                    <div className="news-skeleton h-1.5 w-6 rounded" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : displayArticles.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Database size={14} className="mx-auto mb-1.5 text-cyan-500/25" />
              <p
                className="text-[8px] text-cyan-500/35"
                style={{ fontFamily: "Space Grotesk, sans-serif" }}
              >
                No articles found
              </p>
              <button
                onClick={handleRefresh}
                className="mt-1 text-cyan-400/50 hover:text-cyan-300 text-[7px] underline"
              >
                Refresh
              </button>
            </div>
          </div>
        ) : (
          <div
            key={listKey}
            className={`space-y-0 ${
              listPhase === "exiting"
                ? "news-list-exiting"
                : listPhase === "entering"
                  ? "news-list-entering"
                  : ""
            }`}
          >
            {displayArticles.slice(0, 10).map((article, idx) => {
              const isNew = newArticleIds.has(article.id);
              const isBookmarked = bookmarkedIds.has(article.id);
              const isBookmarkPending =
                addBookmarkMutation.isPending ||
                removeBookmarkMutation.isPending;
              return (
                <div
                  key={article.id}
                  className={`flex items-start gap-2.5 py-2 px-1.5 cursor-pointer group hover:bg-cyan-500/5 transition-colors ${
                    idx < Math.min(displayArticles.length, 10) - 1
                      ? "border-b border-cyan-500/6"
                      : ""
                  } ${isNew ? "news-item-new" : "news-card-enter"}`}
                  style={
                    !isNew ? { animationDelay: `${idx * 40}ms` } : undefined
                  }
                  onClick={() => {
                    playClickSound();
                    window.open(article.url, "_blank");
                  }}
                  onMouseEnter={playHoverSound}
                >
                  {/* Category dot */}
                  <div className="relative flex-shrink-0 mt-[5px]">
                    <div
                      className={`w-1.5 h-1.5 rounded-full ${CATEGORY_DOT[article.category] || "bg-cyan-400"}`}
                      style={{ opacity: isNew ? 1 : 0.6 }}
                    />
                    {isNew && (
                      <div
                        className={`absolute inset-0 w-1.5 h-1.5 rounded-full ${CATEGORY_DOT[article.category] || "bg-cyan-400"} animate-ping`}
                        style={{ opacity: 0.4 }}
                      />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <h4
                      className={`text-[9px] sm:text-[10px] leading-snug group-hover:text-cyan-100 transition-colors line-clamp-2 ${
                        isNew ? "text-cyan-200" : "text-cyan-300/80"
                      }`}
                      style={{ fontFamily: "Space Grotesk, sans-serif" }}
                    >
                      {isNew && (
                        <span
                          className="text-[6px] sm:text-[7px] text-cyan-400 border border-cyan-400/30 px-1 py-px mr-1.5 uppercase tracking-wider inline-block align-middle"
                          style={{ fontFamily: "Share Tech Mono, monospace" }}
                        >
                          new
                        </span>
                      )}
                      {article.title}
                      <ExternalLink
                        size={7}
                        className="inline-block ml-1 opacity-0 group-hover:opacity-50 transition-opacity align-middle"
                      />
                    </h4>
                    {/* LLM summary if available */}
                    {article.llmEnriched && article.aiSummary && (
                      <p
                        className="text-[7px] text-cyan-500/40 mt-0.5 line-clamp-1 italic"
                        style={{ fontFamily: "Space Grotesk, sans-serif" }}
                      >
                        {article.aiSummary}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span
                        className="text-[6px] sm:text-[7px] text-cyan-500/30 truncate"
                        style={{ fontFamily: "Share Tech Mono, monospace" }}
                      >
                        {formatSource(article.source)}
                      </span>
                      <span className="text-[5px] text-cyan-500/15">•</span>
                      <span
                        className="text-[6px] sm:text-[7px] text-cyan-500/20 flex-shrink-0"
                        style={{ fontFamily: "Share Tech Mono, monospace" }}
                      >
                        {formatTimeAgo(article.publishedAt)}
                      </span>
                      {/* Credibility badge — only worth surfacing for tier 1-2 */}
                      {isHighTier(article.sourceTier) && (
                        <span
                          className={`text-[5px] sm:text-[6px] border px-1 py-px flex-shrink-0 ${TIER_STYLES[article.sourceTier]}`}
                          style={{ fontFamily: "Share Tech Mono, monospace" }}
                          title={TIER_LABELS[article.sourceTier]}
                        >
                          T{article.sourceTier}
                        </span>
                      )}
                      {/* Relevance score badge — color-coded by level */}
                      {article.llmEnriched &&
                        article.relevanceScore !== undefined &&
                        article.relevanceScore > 0 &&
                        (() => {
                          const score = article.relevanceScore;
                          const colorClass =
                            score >= 90
                              ? "text-emerald-400/90 border-emerald-400/35"
                              : score >= 75
                                ? "text-amber-400/80 border-amber-400/30"
                                : score >= 60
                                  ? "text-cyan-300/70 border-cyan-400/25"
                                  : "text-cyan-500/30 border-cyan-500/15";
                          return (
                            <span
                              className={`text-[5px] sm:text-[6px] border px-1 py-px flex-shrink-0 ${colorClass}`}
                              style={{
                                fontFamily: "Share Tech Mono, monospace",
                              }}
                              title={`AI Relevance Score: ${score}/100${
                                score >= 90
                                  ? " — Breakthrough!"
                                  : score >= 75
                                    ? " — High relevance"
                                    : score >= 60
                                      ? " — Relevant"
                                      : " — Low relevance"
                              }`}
                            >
                              {score}
                            </span>
                          );
                        })()}
                    </div>
                    {isAuthenticated && (
                      <button
                        type="button"
                        aria-label={
                          isBookmarked
                            ? "Удалить из сохранённых"
                            : "Сохранить для чтения"
                        }
                        title={
                          isBookmarked
                            ? "Удалить из сохранённых"
                            : "Сохранить для чтения"
                        }
                        disabled={isBookmarkPending}
                        onClick={event => {
                          event.stopPropagation();
                          playClickSound();
                          if (isBookmarked) {
                            removeBookmarkMutation.mutate({
                              articleId: article.id,
                            });
                          } else {
                            addBookmarkMutation.mutate({
                              articleId: article.id,
                            });
                          }
                        }}
                        className={`mt-0.5 flex-shrink-0 p-1 border transition-colors ${
                          isBookmarked
                            ? "text-cyan-200 border-cyan-400/45 bg-cyan-400/10"
                            : "text-cyan-500/35 border-cyan-500/15 hover:text-cyan-200 hover:border-cyan-400/35"
                        } disabled:opacity-40`}
                      >
                        {isBookmarked ? (
                          <BookmarkCheck size={10} />
                        ) : (
                          <Bookmark size={10} />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom status */}
      <div
        className="mt-1.5 pt-1.5 border-t border-cyan-500/8 text-[6px] sm:text-[7px] text-cyan-500/20 flex justify-between items-center"
        style={{ fontFamily: "Share Tech Mono, monospace" }}
      >
        <span>{displayArticles.length} articles</span>
        <div className="flex items-center gap-1.5">
          {sortBy === "relevance" && (
            <span className="text-cyan-400/40 flex items-center gap-0.5">
              <TrendingUp size={6} />
              <span>BY RELEVANCE</span>
            </span>
          )}
          {minRelevance > 0 && (
            <span className="text-amber-400/40">≥{minRelevance}</span>
          )}
          <span className="hidden sm:inline">Nature • arXiv • IEEE</span>
        </div>
      </div>

      {/* Scanline */}
      <div className="absolute inset-0 hud-scanlines pointer-events-none" />
    </div>
  );
}
