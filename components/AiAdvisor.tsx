import React, { useState } from 'react';
import { Sparkles, RefreshCw, AlertTriangle, TrendingUp, CheckCircle } from 'lucide-react';
import { Campaign, AiRecommendation } from '../types';
import { analyzePerformance } from '../services/geminiService';

interface AiAdvisorProps {
  campaigns: Campaign[];
}

const AiAdvisor: React.FC<AiAdvisorProps> = ({ campaigns }) => {
  const [recommendations, setRecommendations] = useState<AiRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const handleAnalysis = async () => {
    setLoading(true);
    const results = await analyzePerformance(campaigns);
    setRecommendations(results);
    setLoading(false);
    setHasRun(true);
  };

  return (
    <div className="bg-slate-900 border border-indigo-500/30 rounded-xl p-6 relative overflow-hidden">
        {/* Background Decorative Gradient */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex justify-between items-center mb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">Gemini AI Advisor</h3>
            <p className="text-slate-400 text-sm">Real-time portfolio optimization</p>
          </div>
        </div>
        <button
          onClick={handleAnalysis}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
            loading 
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'
          }`}
        >
          {loading ? (
            <>
              <RefreshCw className="animate-spin" size={16} />
              Analyzing Data...
            </>
          ) : (
            <>
              <Sparkles size={16} />
              {hasRun ? 'Refresh Analysis' : 'Generate Insights'}
            </>
          )}
        </button>
      </div>

      {!hasRun && !loading && (
        <div className="text-center py-8 text-slate-500 border-2 border-dashed border-slate-800 rounded-lg">
          <Sparkles className="mx-auto mb-3 opacity-50" size={32} />
          <p>Click "Generate Insights" to let Gemini 3 Flash analyze your campaign performance.</p>
        </div>
      )}

      {loading && (
        <div className="space-y-4 animate-pulse">
           <div className="h-20 bg-slate-800 rounded-lg"></div>
           <div className="h-20 bg-slate-800 rounded-lg"></div>
           <div className="h-20 bg-slate-800 rounded-lg"></div>
        </div>
      )}

      {hasRun && !loading && (
        <div className="space-y-4 relative z-10">
          {recommendations.map((rec, idx) => (
            <div 
                key={idx} 
                className={`p-4 rounded-lg border-l-4 bg-slate-800/80 backdrop-blur-sm ${
                    rec.severity === 'high' ? 'border-l-rose-500' : 
                    rec.severity === 'medium' ? 'border-l-amber-500' : 'border-l-emerald-500'
                }`}
            >
              <div className="flex justify-between items-start mb-1">
                <h4 className="font-semibold text-slate-100 flex items-center gap-2">
                    {rec.severity === 'high' && <AlertTriangle size={16} className="text-rose-500" />}
                    {rec.severity === 'medium' && <TrendingUp size={16} className="text-amber-500" />}
                    {rec.severity === 'low' && <CheckCircle size={16} className="text-emerald-500" />}
                    {rec.title}
                </h4>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                    rec.severity === 'high' ? 'bg-rose-500/20 text-rose-400' : 
                    rec.severity === 'medium' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                    {rec.severity} priority
                </span>
              </div>
              <p className="text-slate-300 text-sm mb-3">{rec.description}</p>
              <div className="bg-slate-900/50 p-2 rounded text-xs text-indigo-200 font-mono">
                Action: {rec.action}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AiAdvisor;
