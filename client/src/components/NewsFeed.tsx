import { useEffect, useState } from 'react';
import { useAudioEngine } from "@/hooks/useAudioEngine";

interface ArxivPaper {
  title: string;
  summary: string;
  published: string;
  link: string;
}

type FilterType = 'ALL' | 'LLM' | 'ROBOTICS' | 'CV';

export function NewsFeed() {
  const [papers, setPapers] = useState<ArxivPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');
  const { playClickSound, playHoverSound } = useAudioEngine();

  const fetchArxivData = async (filter: FilterType) => {
    setLoading(true);
    try {
      let searchQuery = 'cat:cs.AI';
      
      // Add specific keywords based on filter
      if (filter === 'LLM') {
        searchQuery += '+AND+(abs:"large language model"+OR+abs:"LLM"+OR+abs:"transformer")';
      } else if (filter === 'ROBOTICS') {
        searchQuery = 'cat:cs.RO+OR+cat:cs.AI+AND+(abs:"robot"+OR+abs:"manipulation")';
      } else if (filter === 'CV') {
        searchQuery = 'cat:cs.CV+OR+cat:cs.AI+AND+(abs:"computer vision"+OR+abs:"object detection")';
      }

      const response = await fetch(
        `https://export.arxiv.org/api/query?search_query=${searchQuery}&start=0&max_results=10&sortBy=submittedDate&sortOrder=descending`
      );
      const text = await response.text();
      
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(text, "text/xml");
      const entries = xmlDoc.getElementsByTagName("entry");
      
      const parsedPapers: ArxivPaper[] = [];
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const title = entry.getElementsByTagName("title")[0]?.textContent?.replace(/\n/g, " ").trim() || "";
        const summary = entry.getElementsByTagName("summary")[0]?.textContent?.replace(/\n/g, " ").trim().substring(0, 150) + "..." || "";
        const published = entry.getElementsByTagName("published")[0]?.textContent?.split("T")[0] || "";
        const link = entry.getElementsByTagName("id")[0]?.textContent || "";
        
        parsedPapers.push({ title, summary, published, link });
      }
      
      setPapers(parsedPapers);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch arXiv data", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArxivData(activeFilter);
    const interval = setInterval(() => fetchArxivData(activeFilter), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [activeFilter]);

  const handleFilterChange = (filter: FilterType) => {
    if (filter === activeFilter) return;
    playClickSound();
    setActiveFilter(filter);
  };

  return (
    <div className="hud-panel p-4 h-full flex flex-col relative overflow-hidden">
      <div className="flex justify-between items-center text-xs text-cyan-500/70 uppercase tracking-widest mb-4 border-b border-cyan-500/30 pb-2">
        <span>ArXiv.org Intelligence Feed</span>
        <div className="flex gap-2">
          {(['ALL', 'LLM', 'ROBOTICS', 'CV'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => handleFilterChange(filter)}
              onMouseEnter={playHoverSound}
              className={`px-2 py-0.5 text-[8px] border transition-all ${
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
      
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 font-mono text-xs scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-transparent">
        {loading ? (
          <div className="space-y-2">
             <div className="text-cyan-500/50 animate-pulse">&gt; Querying arXiv database for {activeFilter} sector...</div>
             <div className="w-full h-1 bg-cyan-900/30 overflow-hidden">
               <div className="h-full bg-cyan-500/50 animate-[loading_1s_ease-in-out_infinite]"></div>
             </div>
          </div>
        ) : (
          papers.map((paper, index) => (
            <div 
              key={index} 
              className="group border-l-2 border-cyan-500/20 pl-3 py-1 hover:border-cyan-400 hover:bg-cyan-900/10 transition-all cursor-pointer"
              onClick={() => {
                playClickSound();
                window.open(paper.link, '_blank');
              }}
              onMouseEnter={playHoverSound}
            >
              <div className="flex justify-between text-[10px] text-cyan-500/50 mb-1">
                <span>{paper.published}</span>
                <span className="opacity-50 group-hover:opacity-100 transition-opacity">OPEN SOURCE</span>
              </div>
              <h4 className="text-cyan-300 font-bold mb-1 group-hover:text-cyan-100 transition-colors line-clamp-2">
                {paper.title}
              </h4>
              <p className="text-cyan-500/70 text-[10px] leading-relaxed line-clamp-2">
                {paper.summary}
              </p>
            </div>
          ))
        )}
      </div>
      
      {/* Scanline overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,240,255,0.02)_50%)] bg-[length:100%_4px] pointer-events-none"></div>
    </div>
  );
}
