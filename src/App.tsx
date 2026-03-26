import React, { useState, useEffect } from "react";
import { 
  TrendingUp, 
  Activity, 
  History, 
  Settings, 
  Play, 
  Pause, 
  Wallet, 
  ChevronRight, 
  AlertCircle,
  BarChart3,
  LayoutDashboard,
  Zap
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import { motion, AnimatePresence } from "motion/react";

// Types
interface Strategy {
  id: string;
  name: string;
  symbol: string;
  status: "active" | "paused";
  config: any;
  lastAction: string;
}

interface Portfolio {
  balance: number;
  assets: Record<string, number>;
  history: any[];
}

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [marketPrices, setMarketPrices] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [portRes, stratRes] = await Promise.all([
        fetch("/api/portfolio"),
        fetch("/api/strategies")
      ]);
      const portData = await portRes.json();
      const stratData = await stratRes.json();
      setPortfolio(portData);
      setStrategies(stratData);
      
      // Fetch prices for active symbols
      const symbols = Array.from(new Set(stratData.map((s: Strategy) => s.symbol)));
      for (const symbol of symbols as string[]) {
        const priceRes = await fetch(`/api/market/${symbol}`);
        const priceData = await priceRes.json();
        setMarketPrices(prev => ({ ...prev, [symbol]: parseFloat(priceData.price) }));
      }
      
      setLoading(false);
    } catch (error) {
      console.error("Fetch error:", error);
    }
  };

  const toggleStrategy = async (id: string) => {
    try {
      await fetch("/api/strategies/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      fetchData();
    } catch (error) {
      console.error("Toggle error:", error);
    }
  };

  const totalValue = portfolio 
    ? portfolio.balance + Object.entries(portfolio.assets).reduce((acc, [symbol, amount]) => {
        const price = marketPrices[`${symbol}USDT`] || 0;
        return acc + (amount * price);
      }, 0)
    : 0;

  const chartData = portfolio?.history.slice(-20).map((h, i) => ({
    name: i,
    price: h.price,
    value: h.type === "BUY" ? -h.amount * h.price : h.amount * h.price
  })) || [];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
            <Zap size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">ZenTrader</h1>
        </div>
        
        <nav className="flex-1 px-4 space-y-1">
          <NavItem 
            active={activeTab === "dashboard"} 
            onClick={() => setActiveTab("dashboard")}
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
          />
          <NavItem 
            active={activeTab === "strategies"} 
            onClick={() => setActiveTab("strategies")}
            icon={<Activity size={20} />}
            label="Estratégias"
          />
          <NavItem 
            active={activeTab === "history"} 
            onClick={() => setActiveTab("history")}
            icon={<History size={20} />}
            label="Histórico"
          />
          <NavItem 
            active={activeTab === "settings"} 
            onClick={() => setActiveTab("settings")}
            icon={<Settings size={20} />}
            label="Configurações"
          />
        </nav>

        <div className="p-4 m-4 bg-emerald-50 rounded-2xl border border-emerald-100">
          <div className="flex items-center gap-2 text-emerald-700 mb-2">
            <AlertCircle size={16} />
            <span className="text-xs font-semibold uppercase tracking-wider">Modo Simulação</span>
          </div>
          <p className="text-xs text-emerald-600 leading-relaxed">
            Você está operando em ambiente de teste. Conecte sua API para lucros reais.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex justify-between items-end mb-10">
          <div>
            <h2 className="text-3xl font-bold mb-1">Bem-vindo, Trader</h2>
            <p className="text-gray-500">Seu bot está trabalhando enquanto você descansa.</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                <Wallet size={24} />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium uppercase">Patrimônio Total</p>
                <p className="text-xl font-bold">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === "dashboard" && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg">Performance Recente</h3>
                    <select className="bg-gray-50 border-none text-sm rounded-lg px-3 py-1 outline-none">
                      <option>Últimas 24h</option>
                      <option>Última Semana</option>
                    </select>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                        <XAxis dataKey="name" hide />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="price" 
                          stroke="#10b981" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorValue)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
                    <h3 className="font-bold text-lg mb-4">Seus Ativos</h3>
                    <div className="space-y-4">
                      {portfolio && Object.entries(portfolio.assets).map(([symbol, amount]) => (
                        <div key={symbol} className="flex justify-between items-center">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center font-bold text-xs">
                              {symbol[0]}
                            </div>
                            <div>
                              <p className="font-bold text-sm">{symbol}</p>
                              <p className="text-xs text-gray-400">{amount.toFixed(4)} unidades</p>
                            </div>
                          </div>
                          <p className="font-bold text-sm">
                            ${(amount * (marketPrices[`${symbol}USDT`] || 0)).toLocaleString()}
                          </p>
                        </div>
                      ))}
                      {portfolio && portfolio.balance > 0 && (
                        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                              <Wallet size={14} />
                            </div>
                            <div>
                              <p className="font-bold text-sm">USDT (Cash)</p>
                              <p className="text-xs text-gray-400">Disponível</p>
                            </div>
                          </div>
                          <p className="font-bold text-sm">${portfolio.balance.toLocaleString()}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-xl">Estratégias Ativas</h3>
                  <button className="text-emerald-600 text-sm font-bold flex items-center gap-1 hover:underline">
                    Ver todas <ChevronRight size={16} />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {strategies.map(strategy => (
                    <StrategyCard 
                      key={strategy.id} 
                      strategy={strategy} 
                      onToggle={() => toggleStrategy(strategy.id)}
                      price={marketPrices[strategy.symbol]}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "strategies" && (
            <motion.div 
              key="strategies"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <h3 className="text-2xl font-bold">Gerenciar Estratégias</h3>
              <div className="grid grid-cols-1 gap-6">
                {strategies.map(strategy => (
                  <div key={strategy.id} className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm flex justify-between items-center">
                    <div className="flex items-center gap-6">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${strategy.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
                        <Activity size={28} />
                      </div>
                      <div>
                        <h4 className="font-bold text-lg">{strategy.name}</h4>
                        <p className="text-gray-500 text-sm">{strategy.symbol} • RSI ({strategy.config.buyRsi}/{strategy.config.sellRsi})</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="text-right">
                        <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Última Ação</p>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${strategy.lastAction === 'BUY' ? 'bg-blue-100 text-blue-600' : strategy.lastAction === 'SELL' ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'}`}>
                          {strategy.lastAction || 'Nenhuma'}
                        </span>
                      </div>
                      <button 
                        onClick={() => toggleStrategy(strategy.id)}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${strategy.status === 'active' ? 'bg-orange-500 text-white shadow-lg shadow-orange-200' : 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'}`}
                      >
                        {strategy.status === 'active' ? <Pause size={20} /> : <Play size={20} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden"
            >
              <div className="p-6 border-bottom border-gray-100">
                <h3 className="text-xl font-bold">Histórico de Operações</h3>
              </div>
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-gray-400 text-xs font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Data</th>
                    <th className="px-6 py-4">Tipo</th>
                    <th className="px-6 py-4">Par</th>
                    <th className="px-6 py-4">Preço</th>
                    <th className="px-6 py-4">Quantidade</th>
                    <th className="px-6 py-4">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {portfolio?.history.slice().reverse().map((trade, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(trade.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${trade.type === 'BUY' ? 'text-blue-600 bg-blue-50' : 'text-orange-600 bg-orange-50'}`}>
                          {trade.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-sm">{trade.symbol}</td>
                      <td className="px-6 py-4 text-sm">${trade.price.toLocaleString()}</td>
                      <td className="px-6 py-4 text-sm">{trade.amount.toFixed(6)}</td>
                      <td className="px-6 py-4 font-bold text-sm">${(trade.amount * trade.price).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-2xl space-y-8"
            >
              <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
                <h3 className="text-2xl font-bold mb-6">Conectar Exchange</h3>
                <p className="text-gray-600 mb-8 leading-relaxed">
                  Para que o ZenTrader possa realizar operações reais em sua conta, você precisa configurar suas chaves de API. 
                  Suas chaves são armazenadas de forma segura no ambiente do servidor.
                </p>
                
                <div className="space-y-6">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <h4 className="font-bold mb-2 flex items-center gap-2">
                      <AlertCircle size={18} className="text-emerald-500" />
                      Como configurar:
                    </h4>
                    <ol className="list-decimal list-inside text-sm text-gray-600 space-y-2">
                      <li>Vá para as configurações de API da sua Exchange (ex: Binance).</li>
                      <li>Crie uma nova chave de API com permissões de <strong>Spot Trading</strong>.</li>
                      <li>No menu de segredos do AI Studio, adicione:</li>
                      <ul className="list-disc list-inside ml-6 mt-1 font-mono text-xs">
                        <li>EXCHANGE_API_KEY</li>
                        <li>EXCHANGE_API_SECRET</li>
                      </ul>
                    </ol>
                  </div>
                  
                  <button className="w-full py-4 bg-[#1A1A1A] text-white rounded-2xl font-bold hover:bg-black transition-all">
                    Salvar Configurações
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
        active 
          ? "bg-[#1A1A1A] text-white shadow-lg shadow-gray-200" 
          : "text-gray-500 hover:bg-gray-100"
      }`}
    >
      {icon}
      <span>{label}</span>
      {active && <motion.div layoutId="active-nav" className="ml-auto w-1.5 h-1.5 bg-emerald-400 rounded-full" />}
    </button>
  );
}

function StrategyCard({ strategy, onToggle, price }: any) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${strategy.status === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-400'}`}>
            <TrendingUp size={20} />
          </div>
          <div>
            <h4 className="font-bold">{strategy.name}</h4>
            <p className="text-xs text-gray-400 uppercase font-bold tracking-widest">{strategy.symbol}</p>
          </div>
        </div>
        <button 
          onClick={onToggle}
          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
            strategy.status === 'active' 
              ? "bg-emerald-500 text-white" 
              : "bg-gray-100 text-gray-400"
          }`}
        >
          {strategy.status === 'active' ? 'Ativo' : 'Pausado'}
        </button>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs text-gray-400 font-medium mb-1">Preço Atual</p>
            <p className="text-xl font-bold">${price?.toLocaleString() || '---'}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400 font-medium mb-1">Última Ação</p>
            <p className={`text-sm font-bold ${strategy.lastAction === 'BUY' ? 'text-blue-600' : 'text-orange-600'}`}>
              {strategy.lastAction || 'Aguardando'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-50 flex justify-between gap-2">
          <div className="flex-1 bg-gray-50 p-2 rounded-xl text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Compra</p>
            <p className="text-sm font-bold text-emerald-600">RSI &lt; {strategy.config.buyRsi}</p>
          </div>
          <div className="flex-1 bg-gray-50 p-2 rounded-xl text-center">
            <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Venda</p>
            <p className="text-sm font-bold text-orange-600">RSI &gt; {strategy.config.sellRsi}</p>
          </div>
        </div>
      </div>
    </div>
  );
}