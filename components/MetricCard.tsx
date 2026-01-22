import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  trend?: number; // Percentage change
  trendLabel?: string;
  icon?: React.ReactNode;
  active?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, trend, trendLabel, icon, active }) => {
  const isPositive = trend && trend > 0;
  const isNeutral = !trend || trend === 0;

  return (
    <div className={`p-5 rounded-xl border transition-all duration-200 ${
      active 
        ? 'bg-blue-600/10 border-blue-500/50 shadow-[0_0_15px_rgba(59,130,246,0.2)]' 
        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
    }`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-slate-400 text-sm font-medium">{title}</span>
        {icon && <div className="text-blue-400">{icon}</div>}
      </div>
      <div className="text-2xl font-bold text-white mb-2">{value}</div>
      
      {trend !== undefined && (
        <div className="flex items-center text-xs">
          <span className={`flex items-center font-medium px-1.5 py-0.5 rounded ${
            isPositive ? 'text-emerald-400 bg-emerald-400/10' : 
            isNeutral ? 'text-slate-400 bg-slate-400/10' : 'text-rose-400 bg-rose-400/10'
          }`}>
            {isPositive ? <ArrowUpRight size={14} className="mr-1" /> : 
             isNeutral ? <Minus size={14} className="mr-1" /> : 
             <ArrowDownRight size={14} className="mr-1" />}
            {Math.abs(trend)}%
          </span>
          <span className="text-slate-500 ml-2">{trendLabel}</span>
        </div>
      )}
    </div>
  );
};

export default MetricCard;
