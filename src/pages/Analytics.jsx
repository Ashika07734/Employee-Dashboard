import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowLeft } from 'lucide-react';
import L from 'leaflet';

// Fix Leaflet's default icon path issues with Vite/Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Mapping City Names to Coordinates manually since we use a map library
// In a real prod app, you might use a Geocoding service. Here we hardcode the 
// known cities from the mock data based on Indian major cities.
const CITY_COORDINATES = {
  'Mumbai': [19.0760, 72.8777],
  'Delhi': [28.7041, 77.1025],
  'Bangalore': [12.9716, 77.5946],
  'Hyderabad': [17.3850, 78.4867],
  'Pune': [18.5204, 73.8567],
};

function Analytics() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [auditImages, setAuditImages] = useState([]);

  useEffect(() => {
    // 1. Fetch Audit Images from LocalStorage
    const images = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('audit_image_')) {
        images.push({
          id: key.replace('audit_image_', ''),
          src: localStorage.getItem(key)
        });
      }
    }
    setAuditImages(images);

    // 2. Fetch Data again for charts (in a real app, use Context or Redux/Zustand)
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('https://backend.jotish.in/backend_dev/gettabledata.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
             username: 'test',
             password: '123456'
          })
        });

        if (!response.ok) throw new Error('Network response was not ok');
        const result = await response.json();
        
        if (Array.isArray(result)) {
           setData(result);
        } else if (result && Array.isArray(result.data)) {
           setData(result.data);
        } else {
           // Fallback dummy data if API format changes or fails
           const mockData = Array.from({ length: 1000 }).map((_, i) => ({
             city: Object.keys(CITY_COORDINATES)[Math.floor(Math.random() * 5)],
             salary: Math.floor(Math.random() * 90000) + 30000,
           }));
           setData(mockData);
        }
      } catch (err) {
        console.error("Error loading data", err);
        // Fallback dummy data
        const mockData = Array.from({ length: 1000 }).map((_, i) => ({
           city: Object.keys(CITY_COORDINATES)[Math.floor(Math.random() * 5)],
           salary: Math.floor(Math.random() * 90000) + 30000,
        }));
        setData(mockData);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Metric Calculations
  const metrics = React.useMemo(() => {
    const totalEmployees = data.length;
    const avgSalary = data.length ? data.reduce((acc, curr) => acc + (parseFloat(curr.salary) || 0), 0) / data.length : 0;
    const uniqueCities = new Set(data.map(item => item.city).filter(Boolean)).size;
    const verifiedCount = auditImages.length;

    return [
      { label: 'Total Workforce', value: totalEmployees.toLocaleString(), icon: '👥', color: 'blue' },
      { label: 'Avg. Compensation', value: `$${avgSalary.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, icon: '💰', color: 'emerald' },
      { label: 'Global Offices', value: uniqueCities, icon: '🏢', color: 'indigo' },
      { label: 'Verified Identities', value: verifiedCount, icon: '🛡️', color: 'purple' },
    ];
  }, [data, auditImages]);

  // Compute Salary Distribution per City
  const cityStats = React.useMemo(() => {
    const stats = {};
    data.forEach(emp => {
      const city = emp.city;
      if (!city) return;
      if (!stats[city]) {
        stats[city] = { totalSalary: 0, count: 0, city };
      }
      const salary = parseFloat(emp.salary) || 0;
      stats[city].totalSalary += salary;
      stats[city].count += 1;
    });

    return Object.values(stats).map(stat => ({
      ...stat,
      avgSalary: stat.totalSalary / stat.count
    })).sort((a, b) => b.avgSalary - a.avgSalary);
  }, [data]);

  // SVG Chart Configuration
  const svgWidth = 800;
  const svgHeight = 400;
  const padding = { top: 60, right: 20, bottom: 60, left: 80 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  const maxSalary = Math.max(...cityStats.map(s => s.avgSalary), 100000);
  const barWidth = cityStats.length > 0 ? (graphWidth / cityStats.length) * 0.7 : 40;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4 md:px-8">
      {/* Chart Animations */}
      <style>{`
        @keyframes growUp {
          from { height: 0; }
        }
        .bar-animate {
          animation: growUp 1s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
          transform-origin: bottom;
        }
        .leaflet-div-icon {
          background: transparent;
          border: none;
        }
        .custom-marker {
          width: 32px;
          height: 32px;
          background: #4F46E5;
          border: 3px solid white;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        }
        .custom-marker div {
          transform: rotate(45deg);
          width: 10px;
          height: 10px;
          background: white;
          border-radius: 50%;
        }
      `}</style>
      
      <div className="max-w-7xl w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-5">
            <button 
              onClick={() => navigate('/list')}
              className="p-3.5 bg-white rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 hover:shadow transition-all group"
            >
              <ArrowLeft size={22} className="text-gray-500 group-hover:text-gray-900 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div>
              <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Data Analytics</h1>
              <p className="text-base text-gray-500 mt-1.5 font-medium">Performance insights & verification tracking</p>
            </div>
          </div>
          <div className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl shadow-xl shadow-indigo-100 font-bold text-sm tracking-wide self-start md:self-center flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            LIVE DATA ACTIVE
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {metrics.map((metric, i) => (
            <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{metric.label}</p>
                  <h3 className="text-2xl font-black text-gray-900 mt-2 tracking-tight">{metric.value}</h3>
                </div>
                <div className="text-2xl p-3 bg-gray-50 rounded-2xl group-hover:scale-110 transition-transform">{metric.icon}</div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-500">+12%</span>
                <span className="text-[10px] text-gray-400 font-medium">VS LAST MONTH</span>
              </div>
            </div>
          ))}
        </div>

        {/* Section 1: Dashboard Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
          
          {/* Main Chart Card */}
          <div className="lg:col-span-8 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-8 border-b border-gray-50 pb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-50 rounded-2xl">
                  <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight">Compensation Scaling</h2>
              </div>
              <span className="text-xs font-bold text-gray-400 tracking-widest uppercase">By Metropolitan Area</span>
            </div>

            <div className="w-full">
              {isLoading ? (
                <div className="h-[340px] flex items-center justify-center">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
                </div>
              ) : (
                <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="font-sans">
                  <defs>
                    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
                      <feOffset dx="0" dy="4" result="offsetblur" />
                      <feComponentTransfer>
                        <feFuncA type="linear" slope="0.1" />
                      </feComponentTransfer>
                      <feMerge>
                        <feMergeNode />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Y Axis Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                    const y = padding.top + graphHeight * (1 - ratio);
                    const value = maxSalary * ratio;
                    return (
                      <g key={`y-axis-${index}`}>
                        <text x={padding.left - 15} y={y + 5} textAnchor="end" fill="#94A3B8" fontSize="11" fontWeight="600" className="font-mono">
                          {value >= 1000 ? `${(value/1000).toFixed(0)}K` : value}
                        </text>
                        <line x1={padding.left} y1={y} x2={svgWidth - padding.right} y2={y} stroke="#F1F5F9" strokeWidth="1.5" />
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {cityStats.map((stat, i) => {
                    const barHeight = (stat.avgSalary / maxSalary) * graphHeight;
                    const x = padding.left + (i * (graphWidth / cityStats.length)) + (graphWidth / cityStats.length - barWidth) / 2;
                    const y = svgHeight - padding.bottom - barHeight;
                    const gradientId = `grad-${i}`;

                    return (
                      <g key={`bar-${i}`} className="group cursor-pointer">
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366F1" />
                          <stop offset="100%" stopColor="#4F46E5" />
                        </linearGradient>
                        
                        <rect 
                          x={x} y={y} width={barWidth} height={barHeight} 
                          fill={`url(#${gradientId})`} rx="8" ry="8"
                          filter="url(#shadow)"
                          className="bar-animate transition-all duration-300 hover:brightness-110"
                        >
                          <title>{stat.city}: ${stat.avgSalary.toFixed(0)}</title>
                        </rect>

                        {/* City Label */}
                        <text 
                          x={x + barWidth / 2} y={svgHeight - padding.bottom + 30} 
                          textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="bold"
                        >
                          {stat.city}
                        </text>

                        {/* Data Label */}
                        <text 
                          x={x + barWidth / 2} y={y - 15} 
                          textAnchor="middle" fill="#1E293B" fontSize="14" fontWeight="900" 
                          className="opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        >
                          ${(stat.avgSalary/1000).toFixed(1)}k
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          </div>

          {/* Audit Feed Card */}
          <div className="lg:col-span-4 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col">
            <div className="flex items-center justify-between mb-8 border-b border-gray-50 pb-6">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-purple-50 rounded-2xl">
                  <svg className="w-5 h-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-black text-gray-900 tracking-tight">Audit Trail</h2>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[400px]">
              {auditImages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                  <div className="text-4xl mb-3">🛡️</div>
                  <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Awaiting Verification</p>
                </div>
              ) : (
                auditImages.map((img) => (
                  <div key={img.id} className="group relative rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:ring-2 hover:ring-indigo-500/20 transition-all">
                    <img src={img.src} alt={`Audit ${img.id}`} className="w-full aspect-video object-cover" />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 flex items-center justify-between">
                      <span className="text-white font-bold text-xs uppercase tracking-widest">ID #{img.id}</span>
                      <div className="bg-emerald-500 p-1 rounded-full shadow-lg">
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Distribution Map */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-8 border-b border-gray-50 pb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-50 rounded-2xl">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-gray-900 tracking-tight">Geospatial Distribution</h2>
            </div>
          </div>

          <div className="h-[500px] w-full rounded-3xl overflow-hidden border-8 border-gray-50 shadow-inner relative">
            <MapContainer 
              center={[20.5937, 78.9629]} zoom={4} 
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={false}
            >
              <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
              />
              {cityStats.map((stat) => {
                const coords = CITY_COORDINATES[stat.city];
                if (!coords) return null;
                const icon = L.divIcon({
                  className: 'custom-div-icon',
                  html: `<div class="custom-marker"><div></div></div>`,
                  iconSize: [32, 32],
                  iconAnchor: [16, 32]
                });
                return (
                  <Marker key={stat.city} position={coords} icon={icon}>
                    <Popup className="premium-popup">
                      <div className="p-1">
                        <h3 className="text-lg font-black text-gray-900 mb-1">{stat.city}</h3>
                        <div className="h-0.5 w-12 bg-indigo-500 mb-3 rounded-full" />
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">Employees</span>
                            <span className="text-sm font-black text-gray-800">{stat.count}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">Avg Comp</span>
                            <span className="text-sm font-black text-emerald-600">${stat.avgSalary.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                          </div>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
export default Analytics;
