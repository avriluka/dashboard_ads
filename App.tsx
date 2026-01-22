import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  BarChart3, 
  Activity, 
  DollarSign, 
  MousePointer2, 
  Eye, 
  Layers,
  Menu,
  Download,
  RefreshCw,
  AlertCircle,
  Calendar,
  Filter,
  PlayCircle
} from 'lucide-react';
import { fetchAdAccounts, fetchInsights, getSyncStatus, triggerSync, exportToCSV, enableDemoMode } from './services/metaDataService';
import { AdAccount, InsightRow, ReportingLevel, LoadingState, SyncStatus } from './types';
import MetricCard from './components/MetricCard';
import PerformanceChart from './components/PerformanceChart';
import AiAdvisor from './components/AiAdvisor';

const App: React.FC = () => {
  // --- Global State ---
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accounts, setAccounts] = useState<AdAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<AdAccount | null>(null);
  
  // Used to force re-fetch when enabling demo mode
  const [refreshKey, setRefreshKey] = useState(0);

  // --- Report Config State ---
  // Default to last 30 days
  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  const [dateStart, setDateStart] = useState(thirtyDaysAgo);
  const [dateStop, setDateStop] = useState(today);
  const [reportLevel, setReportLevel] = useState<ReportingLevel>(ReportingLevel.CAMPAIGN);

  // --- Data State ---
  const [insights, setInsights] = useState<InsightRow[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  
  // --- Loading States ---
  const [accountStatus, setAccountStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [dataStatus, setDataStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [syncTriggerStatus, setSyncTriggerStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Initialize: Fetch Accounts
  useEffect(() => {
    const init = async () => {
      setAccountStatus(LoadingState.LOADING);
      try {
        const accs = await fetchAdAccounts();
        setAccounts(accs);
        if (accs.length > 0) {
          setSelectedAccount(accs[0]);
        }
        setAccountStatus(LoadingState.SUCCESS);
      } catch (e) {
        setAccountStatus(LoadingState.ERROR);
        setErrorMsg("Failed to load ad accounts. Connection refused.");
      }
    };
    init();
  }, [refreshKey]);

  // 2. Fetch Data & Sync Status when dependencies change
  useEffect(() => {
    if (!selectedAccount) return;

    const loadData = async () => {
      setDataStatus(LoadingState.LOADING);
      setErrorMsg(null);
      
      try {
        // Parallel fetch: Insights and Sync Status
        const [rows, status] = await Promise.all([
          fetchInsights({
            accountId: selectedAccount.id,
            level: reportLevel,
            dateStart,
            dateStop
          }),
          getSyncStatus(selectedAccount.id)
        ]);

        setInsights(rows);
        setSyncStatus(status);
        setDataStatus(LoadingState.SUCCESS);
      } catch (e) {
        console.error(e);
        setDataStatus(LoadingState.ERROR);
        setErrorMsg("Failed to fetch report data.");
      }
    };

    loadData();
  }, [selectedAccount, reportLevel, dateStart, dateStop, refreshKey]);

  // Handle Manual Sync
  const handleTriggerSync = async () => {
    if (!selectedAccount) return;
    setSyncTriggerStatus(LoadingState.LOADING);
    try {
      await triggerSync(selectedAccount.id, dateStart, dateStop);
      // Re-fetch status immediately
      const status = await getSyncStatus(selectedAccount.id);
      setSyncStatus(status);
      setSyncTriggerStatus(LoadingState.SUCCESS);
      setTimeout(() => setSyncTriggerStatus(LoadingState.IDLE), 3000);
    } catch (e) {
      setSyncTriggerStatus(LoadingState.ERROR);
    }
  };

  const activateDemoMode = () => {
    enableDemoMode();
    setRefreshKey(prev => prev + 1);
    setErrorMsg(null);
  };

  // Aggregations for Header Cards (Client-side sum of the current view)
  const totalSpend = insights.reduce((sum, row) => sum + (row.spend || 0), 0);
  const totalImpressions = insights.reduce((sum, row) => sum + (row.impressions || 0), 0);
  const totalClicks = insights.reduce((sum, row) => sum + (row.clicks || 0), 0);
  const avgCtr = insights.length > 0 
    ? (totalClicks / totalImpressions) * 100 
    : 0;

  // Chart Data Preparation (Aggregate by Date)
  const chartData = Object.values(insights.reduce((acc, row) => {
    if (!acc[row.date]) {
      acc[row.date] = { date: row.date, spend: 0, impressions: 0, clicks: 0 };
    }
    acc[row.date].spend += row.spend;
    acc[row.date].impressions += row.impressions;
    acc[row.date].clicks += row.clicks;
    return acc;
  }, {} as Record<string, { date: string; spend: number; impressions: number; clicks: number }>)).sort((a, b) => a.date.localeCompare(b.date));

  // Transform insights for AI Advisor (It expects Campaign objects)
  const aiCampaigns = insights.map((row, idx) => ({
    id: row.campaign_id || `row-${idx}`,
    name: row.campaign_name || row.adset_name || row.ad_name || 'Unknown',
    status: 'UNKNOWN', // Insights endpoint usually implies active or recently active
    objective: 'UNKNOWN',
    insights: {
      spend: row.spend,
      impressions: row.impressions,
      clicks: row.clicks,
      ctr: row.ctr,
      cpc: row.cpc,
      cpm: row.cpm
    }
  }));

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex overflow-hidden font-sans">
      
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3 text-blue-500">
              <Layers size={28} />
              <span className="text-xl font-bold tracking-tight text-white">Meta AI Pro</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
            <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Workspaces
            </div>
            {accountStatus === LoadingState.LOADING ? (
               <div className="px-3 text-sm text-slate-500 animate-pulse">Loading accounts...</div>
            ) : accountStatus === LoadingState.ERROR ? (
               <div className="mx-3 p-3 bg-slate-800 rounded-lg border border-slate-700">
                 <div className="flex items-center gap-2 text-rose-400 mb-2">
                   <AlertCircle size={16} />
                   <span className="text-xs font-medium">Connection Failed</span>
                 </div>
                 <p className="text-[10px] text-slate-400 mb-3 leading-relaxed">
                   Backend is unreachable. Enable demo mode to preview functionality.
                 </p>
                 <button 
                   onClick={activateDemoMode}
                   className="w-full flex items-center justify-center gap-2 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded transition-colors"
                 >
                   <PlayCircle size={12} />
                   Enable Demo Mode
                 </button>
               </div>
            ) : (
              accounts.map(acc => (
                <button
                  key={acc.id}
                  onClick={() => {
                    setSelectedAccount(acc);
                    setSidebarOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors truncate ${
                    selectedAccount?.id === acc.id 
                      ? 'bg-slate-800 text-blue-400 border border-slate-700' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <div className="font-medium truncate">{acc.name}</div>
                  <div className="text-xs opacity-70">{acc.id}</div>
                </button>
              ))
            )}
            
            <div className="mt-8 px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tools
            </div>
            <button className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/20">
              <LayoutDashboard size={18} />
              Reporting
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
              <BarChart3 size={18} />
              BigQuery Logs
            </button>
          </div>
          
          {/* Sync Status Footer */}
          <div className="p-4 border-t border-slate-800 bg-slate-900/50">
             <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs text-slate-400">
                   <span>Backend Status</span>
                   <span className={`w-2 h-2 rounded-full ${syncStatus?.status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                </div>
                <div className="text-[10px] text-slate-500 truncate">
                  {syncStatus?.last_synced_at 
                    ? `Synced: ${new Date(syncStatus.last_synced_at).toLocaleString()}` 
                    : 'Not synced recently'}
                </div>
                <button 
                  onClick={handleTriggerSync}
                  disabled={syncTriggerStatus === LoadingState.LOADING || accountStatus === LoadingState.ERROR}
                  className="mt-1 flex items-center justify-center gap-2 w-full py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs text-slate-300 transition-colors border border-slate-700 disabled:opacity-50"
                >
                  <RefreshCw size={12} className={syncTriggerStatus === LoadingState.LOADING ? "animate-spin" : ""} />
                  {syncTriggerStatus === LoadingState.LOADING ? 'Syncing...' : 'Trigger Sync'}
                </button>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Top Header */}
        <header className="h-auto lg:h-20 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm flex flex-col lg:flex-row items-start lg:items-center justify-between px-4 lg:px-8 py-3 z-30 gap-4 lg:gap-0">
          <div className="flex items-center gap-4 w-full lg:w-auto">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <Menu size={24} />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-white truncate">
                {selectedAccount ? selectedAccount.name : 'Select Account'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="bg-slate-800 px-1.5 py-0.5 rounded">{selectedAccount?.currency}</span>
                <span>ID: {selectedAccount?.id}</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Date Range Picker */}
            <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-1 border border-slate-700">
               <Calendar size={14} className="ml-2 text-slate-400"/>
               <input 
                  type="date" 
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  className="bg-transparent text-sm text-slate-200 focus:outline-none w-28 p-1"
               />
               <span className="text-slate-500">-</span>
               <input 
                  type="date" 
                  value={dateStop}
                  onChange={(e) => setDateStop(e.target.value)}
                  className="bg-transparent text-sm text-slate-200 focus:outline-none w-28 p-1"
               />
            </div>
            
            {/* Export Button */}
            <button 
              onClick={() => exportToCSV(insights, `report_${selectedAccount?.id}_${dateStart}`)}
              disabled={insights.length === 0}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors border border-slate-700 disabled:opacity-50"
            >
              <Download size={16} />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-[#0f172a]">
          {errorMsg ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 flex items-center gap-3">
              <AlertCircle size={20} />
              {errorMsg}
            </div>
          ) : (
            <div className="max-w-7xl mx-auto space-y-6">
              
              {/* KPI Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard 
                  title="Total Spend" 
                  value={`$${totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  icon={<DollarSign size={20} />}
                  active={true}
                />
                <MetricCard 
                  title="Impressions" 
                  value={totalImpressions.toLocaleString()}
                  icon={<Eye size={20} />}
                />
                <MetricCard 
                  title="Link Clicks" 
                  value={totalClicks.toLocaleString()}
                  icon={<MousePointer2 size={20} />}
                />
                <MetricCard 
                  title="Avg. CTR" 
                  value={!isNaN(avgCtr) ? `${avgCtr.toFixed(2)}%` : '0.00%'}
                  icon={<Activity size={20} />}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Main Chart */}
                  <div className="lg:col-span-2">
                      <PerformanceChart data={chartData} />
                  </div>

                  {/* AI Sidebar */}
                  <div className="lg:col-span-1">
                      <AiAdvisor campaigns={aiCampaigns} />
                  </div>
              </div>

              {/* Data Table */}
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden flex flex-col">
                  <div className="px-6 py-4 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <h3 className="font-semibold text-white flex items-center gap-2">
                        <Filter size={18} className="text-blue-400" />
                        Detailed Report
                      </h3>
                      
                      {/* Drill-down Selector */}
                      <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
                        {[ReportingLevel.CAMPAIGN, ReportingLevel.ADSET, ReportingLevel.AD].map((lvl) => (
                          <button
                            key={lvl}
                            onClick={() => setReportLevel(lvl)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-all ${
                              reportLevel === lvl 
                                ? 'bg-blue-600 text-white shadow-md' 
                                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                  </div>
                  
                  <div className="overflow-x-auto min-h-[300px]">
                      <table className="w-full text-sm text-left">
                          <thead className="text-xs text-slate-400 uppercase bg-slate-900/50 sticky top-0">
                              <tr>
                                  <th className="px-6 py-3 font-medium">Date</th>
                                  <th className="px-6 py-3 font-medium">Name</th>
                                  <th className="px-6 py-3 font-medium text-right">Spend</th>
                                  <th className="px-6 py-3 font-medium text-right">Impr.</th>
                                  <th className="px-6 py-3 font-medium text-right">Clicks</th>
                                  <th className="px-6 py-3 font-medium text-right">Actions</th>
                                  <th className="px-6 py-3 font-medium text-right">CTR</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-700/50">
                              {dataStatus === LoadingState.LOADING ? (
                                  <tr>
                                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex justify-center items-center gap-3">
                                          <RefreshCw className="animate-spin" size={20} />
                                          Loading data from BigQuery...
                                        </div>
                                      </td>
                                  </tr>
                              ) : insights.length === 0 ? (
                                  <tr>
                                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                                        No data found for this period. Try syncing or changing dates.
                                      </td>
                                  </tr>
                              ) : (
                                insights.map((row, idx) => (
                                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                                      <td className="px-6 py-4 text-slate-400 whitespace-nowrap">{row.date}</td>
                                      <td className="px-6 py-4 font-medium text-white max-w-[200px] truncate" title={row.campaign_name || row.adset_name || row.ad_name}>
                                          {row.campaign_name || row.adset_name || row.ad_name || 'N/A'}
                                      </td>
                                      <td className="px-6 py-4 text-right font-mono text-emerald-400">
                                          ${row.spend?.toLocaleString(undefined, {minimumFractionDigits: 2})}
                                      </td>
                                      <td className="px-6 py-4 text-right text-slate-300">
                                          {row.impressions?.toLocaleString()}
                                      </td>
                                      <td className="px-6 py-4 text-right text-slate-300">
                                          {row.clicks?.toLocaleString()}
                                      </td>
                                      <td className="px-6 py-4 text-right text-slate-300">
                                          {row.actions?.toLocaleString()}
                                      </td>
                                      <td className="px-6 py-4 text-right text-slate-300">
                                          {row.ctr ? row.ctr.toFixed(2) : '0.00'}%
                                      </td>
                                  </tr>
                                ))
                              )}
                          </tbody>
                      </table>
                  </div>
              </div>

            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;