import { useEffect, useState } from 'react';
import { useAudioEngine } from "@/hooks/useAudioEngine";

interface ArxivPaper {
  title: string;
  summary: string;
  published: string;
  link: string;
}

export function NewsFeed() {
  const [papers, setPapers] = useState<ArxivPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const { playClickSound } = useAudioEngine();

  useEffect(() => {
    const fetchArxivData = async () => {
      try {
        // Fetch latest AI papers from arXiv API
        const response = await fetch(
          'https://export.arxiv.org/api/query?search_query=cat:cs.AI&start=0&max_results=5&sortBy=submittedDate&sortOrder=descending'
        );
        const text = await response.text();
        
        // Simple XML parsing
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, "text/xml");
        const entries = xmlDoc.getElementsByTagName("entry");
        
        const parsedPapers: ArxivPaper[] = [];
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const title = entry.getElementsByTagName("title")[0]?.textContent?.replace(/\n/g, " ").trim() || "";
          const summary = entry.getElementsByTagName("summary")[0]?.textContent?.replace(/\n/g, " ").trim().substring(0, 100) + "..." || "";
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

    fetchArxivData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchArxivData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hud-panel p-4 h-full flex flex-col relative overflow-hidden">
      <div className="flex justify-between items-center text-xs text-cyan-500/70 uppercase tracking-widest mb-4 border-b border-cyan-500/30 pb-2">
        <span>ArXiv.org Intelligence Feed</span>
        <span className="animate-pulse text-cyan-400">LIVE</span>
      </div>
      
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 font-mono text-xs scrollbar-thin scrollbar-thumb-cyan-500/30 scrollbar-track-transparent">
        {loading ? (
          <div className="text-cyan-500/50 animate-pulse">&gt; Establishing secure connection to arXiv database...</div>
        ) : (
          papers.map((paper, index) => (
            <div 
              key={index} 
              className="group border-l-2 border-cyan-500/20 pl-3 py-1 hover:border-cyan-400 hover:bg-cyan-900/10 transition-all cursor-pointer"
              onClick={() => {
                playClickSound();
                window.open(paper.link, '_blank');
              }}
            >
              <div className="flex justify-between text-[10px] text-cyan-500/50 mb-1">
                <span>{paper.published}</span>
                <span>ID: {paper.link.split('/').pop()}</span>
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
