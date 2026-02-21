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
    summary: "We investigate scaling laws for language model performance on the cross-entropy loss...",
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
];

const CATEGORY_STYLES: Record<string, string> = {
  ai: 'border-purple-500/40 text-purple-400 bg-purple-500/5',
  quantum: 'border-blue-400/40 text-blue-400 bg-blue-500/5',
  robotics: 'border-orange-400/40 text-orange-400 bg-orange-500/5',
  fusion: 'border-yellow-400/40 text-yellow-400 bg-yellow-500/5',
  compute: 'border-green-400/40 text-green-400 bg-green-500/5',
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

  const formatDate = (date: Date | string | null) => {
    if (!date) return "Unknown";
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatSource = (source: string) => {
    return SOURCE_NAMES[source] || source.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="p-3 sm:p-4 h-full flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-1.5 sm:gap-2 mb-3 sm:mb-4 border-b border-cyan-500/20 pb-2">
        <div className="flex justify-between items-center text-[9px] sm:text-[10px] text-cyan-500/60 uppercase tracking-[0.2em]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
          <div className="flex items-center gap-1.5 sm:gap-2">
            {isOnline ? (
              <div className="relative">
                <Wifi size={10} className="sm:w-3 sm:h-3 text-green-400" />
                <div className="absolute inset-0 w-full h-full bg-green-400/30 blur-sm rounded-full" />
              </div>
            ) : (
              <WifiOff size={10} className="sm:w-3 sm:h-3 text-red-400" />
            )}
            <span className="hidden sm:inline">Feed</span>
          </div>
          <button
            onClick={handleRefresh}
            onMouseEnter={playHoverSound}
            disabled={isRefreshing || refreshMutation.isPending}
            className="p-1.5 sm:p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50 active:bg-cyan-500/20"
            title="Refresh news from all sources"
          >
            <RefreshCw size={13} className={isRefreshing || refreshMutation.isPending ? "animate-spin" : ""} />
          </button>
        </div>
        
        {stats && stats.total > 0 && (
          <div className="text-[7px] sm:text-[8px] text-cyan-500/40 flex gap-1.5 sm:gap-2 flex-wrap" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
            <span>{stats.total} articles</span>
            <span className="hidden sm:inline">•</span>
            {stats.bySource.slice(0, 3).map((s: { source: string; count: number }) => (
              <span key={s.source} className="hidden sm:inline">{formatSource(s.source)}: {s.count}</span>
            ))}
          </div>
        )}

        {/* Filter buttons */}
        <div className="flex gap-1 sm:gap-1.5 w-full overflow-x-auto pb-1 no-scrollbar -mx-1 px-1">
          {(['all', 'ai', 'quantum', 'robotics', 'fusion', 'compute'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => handleFilterChange(filter)}
              onMouseEnter={playHoverSound}
              className={`px-2 sm:px-2.5 py-0.5 sm:py-1 text-[8px] sm:text-[9px] border transition-all whitespace-nowrap uppercase tracking-wider active:scale-95 ${
                activeFilter === filter 
                  ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200 shadow-[0_0_12px_rgba(0,240,255,0.15)]' 
                  : 'border-cyan-500/15 text-cyan-500/40 hover:border-cyan-400/30 hover:text-cyan-400/70'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      
      {/* Articles list */}
      <div className="flex-1 overflow-y-auto pr-1 sm:pr-2 space-y-2.5 sm:space-y-3 text-xs custom-scrollbar overscroll-contain">
        {isLoading ? (
          <div className="space-y-3">
            <div className="text-cyan-500/50 animate-pulse text-[10px] sm:text-[11px]" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
              &gt; Querying global intelligence network...
            </div>
            <div className="w-full hud-progress h-1">
              <div className="hud-progress-bar h-full w-full" style={{ animation: 'progress-shimmer 1s ease-in-out infinite' }} />
            </div>
            <div className="text-cyan-500/25 text-[8px] sm:text-[9px]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
              Scanning: Nature, Science, arXiv, MIT Tech Review, IEEE...
            </div>
          </div>
        ) : displayArticles.length === 0 ? (
          <div className="text-cyan-500/50 text-center py-6 sm:py-8">
            <Database size={18} className="sm:w-5 sm:h-5 mx-auto mb-2 opacity-40" />
            <p className="text-[10px] sm:text-[11px]" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>No articles found.</p>
            <button
              onClick={handleRefresh}
              className="mt-2 text-cyan-400 hover:text-cyan-300 underline text-[10px] sm:text-[11px] py-1"
            >
              Refresh news feed
            </button>
          </div>
        ) : (
          displayArticles.map((article) => (
            <div 
              key={article.id} 
              className="group border-l-2 border-cyan-500/10 pl-2.5 sm:pl-3 py-1.5 sm:py-2 hover:border-cyan-400/60 hover:bg-cyan-900/8 active:bg-cyan-900/15 transition-all cursor-pointer"
              onClick={() => { playClickSound(); window.open(article.url, '_blank'); }}
              onMouseEnter={playHoverSound}
            >
              <div className="flex justify-between text-[8px] sm:text-[9px] text-cyan-500/40 mb-1 gap-1.5 sm:gap-2">
                <div className="flex items-center gap-1 sm:gap-2 min-w-0" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  <span className="text-cyan-400/60 truncate">{formatSource(article.source)}</span>
                  <span className="flex-shrink-0 text-cyan-500/20">•</span>
                  <span className="flex-shrink-0">{formatDate(article.publishedAt)}</span>
                </div>
                <span className={`uppercase px-1.5 py-0.5 text-[6px] sm:text-[7px] border flex-shrink-0 tracking-wider ${
                  CATEGORY_STYLES[article.category] || 'border-cyan-500/20 text-cyan-500/40'
                }`} style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                  {article.category}
                </span>
              </div>
              <h4 className="text-cyan-300/90 font-semibold mb-0.5 sm:mb-1 group-hover:text-cyan-100 transition-colors line-clamp-2 text-[10px] sm:text-[11px] leading-snug" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                {article.title}
                <ExternalLink size={8} className="inline-block ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              {article.summary && (
                <p className="text-cyan-500/50 text-[8px] sm:text-[9px] leading-relaxed line-clamp-1 sm:line-clamp-2" style={{ fontFamily: 'Inter, sans-serif' }}>
                  {article.summary}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Status bar */}
      <div className="mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-cyan-500/15 text-[7px] sm:text-[8px] text-cyan-500/30 flex justify-between" style={{ fontFamily: 'Share Tech Mono, monospace' }}>
        <span>
          {isOnline ? "LIVE" : "OFFLINE"} • {displayArticles.length} articles
        </span>
        <span className="hidden sm:inline">
          Sources: Nature, Science, arXiv, IEEE, MIT, Wired
        </span>
      </div>
      
      {/* Scanline overlay */}
      <div className="absolute inset-0 hud-scanlines pointer-events-none" />
    </div>
  );
}
