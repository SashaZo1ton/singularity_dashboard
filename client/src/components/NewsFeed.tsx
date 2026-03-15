import { useState } from 'react';
import { useAudioEngine } from "@/hooks/useAudioEngine";
import { trpc } from "@/lib/trpc";
import { RefreshCw, ExternalLink, Database, Wifi, WifiOff } from "lucide-react";

type FilterType = 'all' | 'ai' | 'quantum' | 'robotics' | 'fusion' | 'compute';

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
}

const SOURCE_NAMES: Record<string, string> = {
  nature: "Nature",
  science: "Science",
  arxiv: "arXiv",
  mit_technology_review: "MIT Tech Review",
  ieee: "IEEE Spectrum",
  wired: "Wired",
  ars_technica: "Ars Technica",
  the_verge: "The Verge",
  techcrunch: "TechCrunch",
};

const FALLBACK_DATA: NewsArticle[] = [
  {
    id: 1, sourceId: "fallback-1", source: "arxiv", category: "ai",
    title: "Scaling Laws for Neural Language Models",
    summary: "We investigate scaling laws for language model performance on the cross-entropy loss. Larger models are significantly more sample-efficient.",
    url: "https://arxiv.org/abs/2001.08361", author: "OpenAI Research",
    publishedAt: new Date("2025-01-15"), imageUrl: null, isFeatured: false, fetchedAt: new Date(),
  },
  {
    id: 2, sourceId: "fallback-2", source: "nature", category: "quantum",
    title: "Quantum Error Correction Breakthrough",
    summary: "New techniques for quantum error correction demonstrate significant improvements in qubit coherence times...",
    url: "https://nature.com/articles/quantum-2025", author: "Google Quantum AI",
    publishedAt: new Date("2025-01-10"), imageUrl: null, isFeatured: false, fetchedAt: new Date(),
  },
  {
    id: 3, sourceId: "fallback-3", source: "ieee", category: "robotics",
    title: "Humanoid Robots Enter Mass Production",
    summary: "Boston Dynamics and Tesla announce major milestones in humanoid robot manufacturing...",
    url: "https://spectrum.ieee.org/humanoid-robots-2025", author: "IEEE Spectrum",
    publishedAt: new Date("2025-01-08"), imageUrl: null, isFeatured: false, fetchedAt: new Date(),
  },
  {
    id: 4, sourceId: "fallback-4", source: "science", category: "fusion",
    title: "ITER Achieves First Plasma Milestone",
    summary: "The international fusion project reaches a critical milestone in its path toward sustained fusion energy...",
    url: "https://science.org/fusion-2025", author: "Science Magazine",
    publishedAt: new Date("2025-01-05"), imageUrl: null, isFeatured: false, fetchedAt: new Date(),
  },
  {
    id: 5, sourceId: "fallback-5", source: "techcrunch", category: "compute",
    title: "NVIDIA Unveils Next-Gen AI Accelerator",
    summary: "New Blackwell Ultra architecture delivers 4x performance improvement for large language model training...",
    url: "https://techcrunch.com/nvidia-2025", author: "TechCrunch",
    publishedAt: new Date("2025-01-03"), imageUrl: null, isFeatured: false, fetchedAt: new Date(),
  },
];

const CATEGORY_DOT_COLORS: Record<string, string> = {
  ai: 'bg-purple-400',
  quantum: 'bg-blue-400',
  robotics: 'bg-orange-400',
  fusion: 'bg-yellow-400',
  compute: 'bg-green-400',
};

const CATEGORY_TAG_STYLES: Record<string, string> = {
  ai: 'text-purple-400/80',
  quantum: 'text-blue-400/80',
  robotics: 'text-orange-400/80',
  fusion: 'text-yellow-400/80',
  compute: 'text-green-400/80',
};

export function NewsFeed() {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { playClickSound, playHoverSound } = useAudioEngine();

  const { data: articles, isLoading, error, refetch } = trpc.news.list.useQuery(
    { category: activeFilter, limit: 20, hoursAgo: 720 },
    { refetchInterval: 5 * 60 * 1000, staleTime: 2 * 60 * 1000 }
  );

  const { data: stats } = trpc.news.stats.useQuery(undefined, {
    refetchInterval: 10 * 60 * 1000,
  });

  const refreshMutation = trpc.news.refresh.useMutation({
    onSuccess: () => { refetch(); setIsRefreshing(false); },
    onError: () => { setIsRefreshing(false); },
  });

  const handleRefresh = () => {
    playClickSound();
    setIsRefreshing(true);
    refreshMutation.mutate();
  };

  const handleFilterChange = (filter: FilterType) => {
    if (filter === activeFilter) return;
    playClickSound();
    setActiveFilter(filter);
  };

  const displayArticles = articles && articles.length > 0 ? articles : (error ? FALLBACK_DATA : []);
  const isOnline = !error && articles !== undefined;

  // Split: first article is featured, rest go to sidebar list
  const featuredArticle = displayArticles.length > 0 ? displayArticles[0] : null;
  const sidebarArticles = displayArticles.slice(1, 6); // max 5 in sidebar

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

  const formatSource = (source: string) => {
    return SOURCE_NAMES[source] || source.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="p-3 sm:p-4 h-full flex flex-col relative overflow-hidden">
      {/* Header row: status + filters + refresh */}
      <div className="flex flex-col gap-1.5 mb-2 sm:mb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] text-cyan-500/50" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            {isOnline ? (
              <div className="relative">
                <Wifi size={9} className="text-green-400" />
                <div className="absolute inset-0 bg-green-400/20 blur-sm rounded-full" />
              </div>
            ) : (
              <WifiOff size={9} className="text-red-400" />
            )}
            <span>{isOnline ? "LIVE" : "OFFLINE"}</span>
            {stats && stats.total > 0 && (
              <span className="text-cyan-500/30">• {stats.total} articles</span>
            )}
          </div>
          <button
            onClick={handleRefresh}
            onMouseEnter={playHoverSound}
            disabled={isRefreshing || refreshMutation.isPending}
            className="p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50 text-cyan-500/50"
            title="Refresh news"
          >
            <RefreshCw size={11} className={isRefreshing || refreshMutation.isPending ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {(['all', 'ai', 'quantum', 'robotics', 'fusion', 'compute'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => handleFilterChange(filter)}
              onMouseEnter={playHoverSound}
              className={`px-2 py-0.5 text-[7px] sm:text-[8px] border transition-all whitespace-nowrap uppercase tracking-wider ${
                activeFilter === filter
                  ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-300'
                  : 'border-cyan-500/10 text-cyan-500/30 hover:border-cyan-400/25 hover:text-cyan-400/60'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Main content: Featured + Sidebar */}
      <div className="flex-1 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-cyan-500/50 animate-pulse text-[10px]" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                &gt; Querying intelligence network...
              </div>
              <div className="w-32 h-[2px] mx-auto mt-2 rounded-full overflow-hidden" style={{ background: 'rgba(0,51,102,0.3)' }}>
                <div className="h-full w-full" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,240,255,0.6), transparent)', animation: 'progress-shimmer 1.5s ease-in-out infinite' }} />
              </div>
            </div>
          </div>
        ) : displayArticles.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Database size={16} className="mx-auto mb-2 text-cyan-500/30" />
              <p className="text-[9px] text-cyan-500/40" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>No articles found</p>
              <button onClick={handleRefresh} className="mt-1.5 text-cyan-400/60 hover:text-cyan-300 text-[8px] underline">
                Refresh feed
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 h-full">
            {/* LEFT: Featured article */}
            {featuredArticle && (
              <div
                className="flex-[3] flex flex-col justify-between cursor-pointer group overflow-hidden relative"
                onClick={() => { playClickSound(); window.open(featuredArticle.url, '_blank'); }}
                onMouseEnter={playHoverSound}
                style={{
                  border: '1px solid rgba(0, 240, 255, 0.1)',
                  background: 'linear-gradient(135deg, rgba(0, 30, 60, 0.15), rgba(0, 10, 30, 0.05))',
                  padding: '10px 12px',
                }}
              >
                {/* Corner accents */}
                <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-500/30" />
                <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-500/30" />
                <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-500/30" />
                <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-500/30" />

                <div>
                  {/* Category + Source */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`uppercase text-[7px] tracking-wider font-semibold ${CATEGORY_TAG_STYLES[featuredArticle.category] || 'text-cyan-500/60'}`} style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                      {featuredArticle.category}
                    </span>
                    <span className="text-[6px] text-cyan-500/25">•</span>
                    <span className="text-[7px] text-cyan-500/35" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                      {formatSource(featuredArticle.source)}
                    </span>
                    <span className="text-[6px] text-cyan-500/25">•</span>
                    <span className="text-[7px] text-cyan-500/25" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                      {formatTimeAgo(featuredArticle.publishedAt)}
                    </span>
                  </div>

                  {/* Headline */}
                  <h3 className="text-[12px] sm:text-[13px] font-bold text-cyan-100/90 leading-snug group-hover:text-white transition-colors line-clamp-3" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                    {featuredArticle.title}
                    <ExternalLink size={9} className="inline-block ml-1.5 opacity-0 group-hover:opacity-60 transition-opacity align-middle" />
                  </h3>

                  {/* Summary */}
                  {featuredArticle.summary && (
                    <p className="text-[8px] sm:text-[9px] text-cyan-500/40 leading-relaxed mt-1.5 line-clamp-2 sm:line-clamp-3" style={{ fontFamily: 'Inter, sans-serif' }}>
                      {featuredArticle.summary}
                    </p>
                  )}
                </div>

                {/* Bottom: author */}
                {featuredArticle.author && (
                  <div className="text-[6px] text-cyan-500/20 mt-2" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                    {featuredArticle.author}
                  </div>
                )}
              </div>
            )}

            {/* RIGHT: Sidebar list */}
            <div className="flex-[2] flex flex-col gap-0 overflow-y-auto custom-scrollbar">
              {sidebarArticles.map((article, idx) => (
                <div
                  key={article.id}
                  className={`flex items-start gap-2 py-1.5 sm:py-2 px-2 cursor-pointer group hover:bg-cyan-500/5 transition-all ${
                    idx < sidebarArticles.length - 1 ? 'border-b border-cyan-500/8' : ''
                  }`}
                  onClick={() => { playClickSound(); window.open(article.url, '_blank'); }}
                  onMouseEnter={playHoverSound}
                >
                  {/* Category dot */}
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1 ${CATEGORY_DOT_COLORS[article.category] || 'bg-cyan-400'}`} style={{ opacity: 0.7 }} />

                  <div className="flex-1 min-w-0">
                    {/* Title */}
                    <h4 className="text-[9px] sm:text-[10px] text-cyan-300/75 font-medium leading-snug group-hover:text-cyan-100 transition-colors line-clamp-2" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                      {article.title}
                    </h4>
                    {/* Source + time */}
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[6px] sm:text-[7px] text-cyan-500/30 truncate" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                        {formatSource(article.source)}
                      </span>
                      <span className="text-[5px] text-cyan-500/15">•</span>
                      <span className="text-[6px] sm:text-[7px] text-cyan-500/20 flex-shrink-0" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
                        {formatTimeAgo(article.publishedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom status bar */}
      <div className="mt-1.5 pt-1.5 border-t border-cyan-500/10 text-[6px] sm:text-[7px] text-cyan-500/20 flex justify-between" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
        <span>{displayArticles.length} articles</span>
        <span className="hidden sm:inline">Sources: Nature, Science, arXiv, IEEE, MIT, Wired</span>
      </div>

      {/* Scanline overlay */}
      <div className="absolute inset-0 hud-scanlines pointer-events-none" />
    </div>
  );
}
