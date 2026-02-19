import { useEffect, useState } from 'react';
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

// Source display names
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

// Fallback data for when API is unavailable
const FALLBACK_DATA: NewsArticle[] = [
  {
    id: 1,
    sourceId: "fallback-1",
    source: "arxiv",
    category: "ai",
    title: "Scaling Laws for Neural Language Models",
    summary: "We investigate scaling laws for language model performance on the cross-entropy loss...",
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
    summary: "New techniques for quantum error correction demonstrate significant improvements in qubit coherence times...",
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
    summary: "Boston Dynamics and Tesla announce major milestones in humanoid robot manufacturing...",
    url: "https://spectrum.ieee.org/humanoid-robots-2025",
    author: "IEEE Spectrum",
    publishedAt: new Date("2025-01-08"),
    imageUrl: null,
    isFeatured: false,
    fetchedAt: new Date(),
  },
];

export function NewsFeed() {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { playClickSound, playHoverSound } = useAudioEngine();

  // Fetch news from API
  const { data: articles, isLoading, error, refetch } = trpc.news.list.useQuery(
    { 
      category: activeFilter,
      limit: 20,
      hoursAgo: 720, // Last 30 days
    },
    {
      refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
      staleTime: 2 * 60 * 1000, // Consider data stale after 2 minutes
    }
  );

  // Get news stats
  const { data: stats } = trpc.news.stats.useQuery(undefined, {
    refetchInterval: 10 * 60 * 1000,
  });

  // Refresh mutation
  const refreshMutation = trpc.news.refresh.useMutation({
    onSuccess: () => {
      refetch();
      setIsRefreshing(false);
    },
    onError: () => {
      setIsRefreshing(false);
    },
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

  // Use fallback data if API fails
  const displayArticles = articles && articles.length > 0 ? articles : (error ? FALLBACK_DATA : []);
  const isOnline = !error && articles !== undefined;

  const formatDate = (date: Date | string | null) => {
    if (!date) return "Unknown";
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatSource = (source: string) => {
    return SOURCE_NAMES[source] || source.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <div className="hud-panel p-4 h-full flex flex-col relative overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-2 mb-4 border-b border-cyan-500/30 pb-2">
        <div className="flex justify-between items-center text-xs text-cyan-500/70 uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Database size={12} />
              Global Intelligence Feed
            </span>
            {isOnline ? (
              <Wifi size={12} className="text-green-400" />
            ) : (
              <WifiOff size={12} className="text-red-400" />
            )}
          </div>
          <button
            onClick={handleRefresh}
            onMouseEnter={playHoverSound}
            disabled={isRefreshing || refreshMutation.isPending}
            className="p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50"
            title="Refresh news from all sources"
          >
            <RefreshCw size={14} className={isRefreshing || refreshMutation.isPending ? "animate-spin" : ""} />
          </button>
        </div>
        
        {/* Stats bar */}
        {stats && stats.total > 0 && (
          <div className="text-[9px] text-cyan-500/50 flex gap-2 flex-wrap">
            <span>{stats.total} articles</span>
            <span>•</span>
            {stats.bySource.slice(0, 4).map((s: { source: string; count: number }) => (
              <span key={s.source}>{formatSource(s.source)}: {s.count}</span>
            ))}
          </div>
        )}

        {/* Filter buttons */}
        <div className="flex gap-2 w-full overflow-x-auto pb-1 no-scrollbar">
          {(['all', 'ai', 'quantum', 'robotics', 'fusion', 'compute'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => handleFilterChange(filter)}
              onMouseEnter={playHoverSound}
              className={`px-2 py-0.5 text-[8px] border transition-all whitespace-nowrap uppercase ${
                activeFilter === filter 
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 shadow-[0_0_10px_rgba(6,182,212,0.3)]' 
                  : 'border-cyan-500/30 text-cyan-500/50 hover:border-cyan-400/50 hover:text-cyan-300'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      
      {/* Articles list */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 font-mono text-xs scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-transparent">
        {isLoading ? (
          <div className="space-y-2">
            <div className="text-cyan-500/50 animate-pulse">&gt; Querying global intelligence network...</div>
            <div className="w-full h-1 bg-cyan-900/30 overflow-hidden">
              <div className="h-full bg-cyan-500/50 animate-[loading_1s_ease-in-out_infinite]"></div>
            </div>
            <div className="text-cyan-500/30 text-[10px]">
              Scanning: Nature, Science, arXiv, MIT Tech Review, IEEE Spectrum, Wired...
            </div>
          </div>
        ) : displayArticles.length === 0 ? (
          <div className="text-cyan-500/50 text-center py-8">
            <Database size={24} className="mx-auto mb-2 opacity-50" />
            <p>No articles found for this category.</p>
            <button
              onClick={handleRefresh}
              className="mt-2 text-cyan-400 hover:text-cyan-300 underline"
            >
              Refresh news feed
            </button>
          </div>
        ) : (
          displayArticles.map((article) => (
            <div 
              key={article.id} 
              className="group border-l-2 border-cyan-500/20 pl-3 py-1 hover:border-cyan-400 hover:bg-cyan-900/10 transition-all cursor-pointer"
              onClick={() => {
                playClickSound();
                window.open(article.url, '_blank');
              }}
              onMouseEnter={playHoverSound}
            >
              <div className="flex justify-between text-[10px] text-cyan-500/50 mb-1 gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-cyan-400/70">{formatSource(article.source)}</span>
                  <span>•</span>
                  <span>{formatDate(article.publishedAt)}</span>
                </div>
                <span className={`uppercase px-1 py-0.5 text-[8px] border ${
                  article.category === 'ai' ? 'border-purple-500/50 text-purple-400' :
                  article.category === 'quantum' ? 'border-blue-500/50 text-blue-400' :
                  article.category === 'robotics' ? 'border-orange-500/50 text-orange-400' :
                  article.category === 'fusion' ? 'border-yellow-500/50 text-yellow-400' :
                  article.category === 'compute' ? 'border-green-500/50 text-green-400' :
                  'border-cyan-500/30 text-cyan-500/50'
                }`}>
                  {article.category}
                </span>
              </div>
              <h4 className="text-cyan-300 font-bold mb-1 group-hover:text-cyan-100 transition-colors line-clamp-2 flex items-start gap-1">
                {article.title}
                <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-1" />
              </h4>
              {article.summary && (
                <p className="text-cyan-500/70 text-[10px] leading-relaxed line-clamp-2">
                  {article.summary}
                </p>
              )}
              {article.author && (
                <p className="text-cyan-500/40 text-[9px] mt-1">
                  By {article.author}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Status bar */}
      <div className="mt-2 pt-2 border-t border-cyan-500/20 text-[9px] text-cyan-500/40 flex justify-between">
        <span>
          {isOnline ? "LIVE" : "OFFLINE"} • {displayArticles.length} articles
        </span>
        <span>
          Sources: Nature, Science, arXiv, IEEE, MIT, Wired
        </span>
      </div>
      
      {/* Scanline overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,240,255,0.02)_50%)] bg-[length:100%_4px] pointer-events-none"></div>
    </div>
  );
}
