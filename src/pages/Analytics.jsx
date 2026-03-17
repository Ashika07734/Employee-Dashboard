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

  // Compute Salary Distribution per City
  const cityStats = React.useMemo(() => {
    const stats = {};
    data.forEach(emp => {
      const city = emp.city;
      if (!city) return;
      if (!stats[city]) {
        stats[city] = { totalSalary: 0, count: 0, city };
      }
      // Parse salary carefully since API might return strings
      const salary = parseFloat(emp.salary) || 0;
      stats[city].totalSalary += salary;
      stats[city].count += 1;
    });

    return Object.values(stats).map(stat => ({
      ...stat,
      avgSalary: stat.totalSalary / stat.count
    })).sort((a, b) => b.avgSalary - a.avgSalary); // Sort descending
  }, [data]);

  // SVG Chart Configuration
  const svgWidth = 800;
  const svgHeight = 400;
  const padding = { top: 40, right: 20, bottom: 60, left: 80 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  const maxSalary = Math.max(...cityStats.map(s => s.avgSalary), 100000);
  const barWidth = graphWidth / (cityStats.length || 1) - 20;

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col items-center py-10 px-4">
      <div className="max-w-6xl w-full">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/list')}
              className="p-2.5 bg-white rounded-full shadow-sm border border-gray-200 hover:bg-gray-50 hover:shadow transition-all group"
            >
              <ArrowLeft size={20} className="text-gray-600 group-hover:text-gray-900" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Data Analytics</h1>
              <p className="text-sm text-gray-500 mt-1 font-medium">Platform insights and geographical distribution</p>
            </div>
          </div>
        </div>

        {/* Section 1: Final Merged Audit Images */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 mb-8">
          <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900">Verified Audit Signatures</h2>
          </div>
          
          {auditImages.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 font-medium">No verified signatures found.</p>
              <p className="text-sm text-gray-400 mt-1">Visit an employee's details page to capture an identity signature.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {auditImages.map((img) => (
                <div key={img.id} className="group border border-gray-100 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="aspect-[4/3] bg-gray-50 overflow-hidden">
                    <img src={img.src} alt={`Audit for ID ${img.id}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="p-4 bg-white border-t border-gray-50 flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900">Employee #{img.id}</span>
                    <span className="text-xs font-medium px-2 py-1 bg-green-50 text-green-700 rounded-full border border-green-100">Verified</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Section 2: Custom SVG Chart */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Average Compensation by City</h2>
              </div>
              <div className="w-full overflow-x-auto">
                {/* SVG implementation using RAW SVG elements */}
                <svg width="100%" height="auto" viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="font-sans">
                  
                  {/* Y Axis Labels and Grid lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                    const y = padding.top + graphHeight * (1 - ratio);
                    const value = maxSalary * ratio;
                    return (
                      <g key={`y-axis-${index}`}>
                        <text x={padding.left - 10} y={y + 5} textAnchor="end" fill="#6B7280" fontSize="12">
                          ${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </text>
                        <line 
                          x1={padding.left} 
                          y1={y} 
                          x2={svgWidth - padding.right} 
                          y2={y} 
                          stroke="#E5E7EB" 
                          strokeWidth="1"
                          strokeDasharray={index === 0 ? "" : "4,4"} 
                        />
                      </g>
                    );
                  })}

                  {/* X Axis Line */}
                  <line 
                    x1={padding.left} 
                    y1={svgHeight - padding.bottom} 
                    x2={svgWidth - padding.right} 
                    y2={svgHeight - padding.bottom} 
                    stroke="#9CA3AF" 
                    strokeWidth="2" 
                  />

                  {/* Bars */}
                  {cityStats.map((stat, i) => {
                    const barHeight = (stat.avgSalary / maxSalary) * graphHeight;
                    const x = padding.left + 10 + (i * (graphWidth / cityStats.length));
                    const y = svgHeight - padding.bottom - barHeight;

                    // Compute gradient for bar
                    const gradientId = `barGradient-${i}`;

                    return (
                      <g key={`bar-${i}`} className="group cursor-pointer">
                        <defs>
                          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3B82F6" />
                            <stop offset="100%" stopColor="#2563EB" />
                          </linearGradient>
                        </defs>
                        
                        {/* Bar Graphic */}
                        <rect 
                          x={x} 
                          y={y} 
                          width={barWidth} 
                          height={barHeight} 
                          fill={`url(#${gradientId})`}
                          rx="4"
                          ry="4"
                          className="transition-all duration-300 ease-in-out hover:opacity-80"
                        />

                        {/* X Axis City Label */}
                        <text 
                          x={x + barWidth / 2} 
                          y={svgHeight - padding.bottom + 20} 
                          textAnchor="middle" 
                          fill="#4B5563" 
                          fontSize="13"
                          fontWeight="500"
                        >
                          {stat.city}
                        </text>

                        {/* Top Label (Salary) */}
                        <text 
                          x={x + barWidth / 2} 
                          y={y - 10} 
                          textAnchor="middle" 
                          fill="#1F2937" 
                          fontSize="12"
                          fontWeight="bold"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ${stat.avgSalary.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Section 3: Geospatial Map */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4">
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Geospatial Distribution</h2>
              </div>
              <div className="h-[400px] w-full rounded-xl overflow-hidden border border-gray-100 shadow-inner">
                <MapContainer 
                  center={[20.5937, 78.9629]} // Center of India
                  zoom={4} 
                  style={{ height: '100%', width: '100%' }}
                  scrollWheelZoom={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  
                  {cityStats.map((stat, i) => {
                    const coords = CITY_COORDINATES[stat.city];
                    if (!coords) return null;
                    
                    return (
                      <Marker key={stat.city} position={coords}>
                        <Popup>
                          <div className="text-center">
                            <h3 className="font-bold text-gray-900 text-base border-b pb-1 mb-2">{stat.city}</h3>
                            <p className="text-sm text-gray-700 mt-1 font-medium">
                              Avg: <span className="text-green-600 font-bold">${stat.avgSalary.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</span>
                            </p>
                            <p className="text-xs text-gray-500 mt-1 font-medium bg-gray-50 rounded px-2 py-1 inline-block">
                              {stat.count} Employees
                            </p>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
              <p className="text-sm text-gray-500 mt-4 italic">
                Note: City-to-coordinate mapping is hardcoded based on known metropolitan areas provided by the mock data, as geospatial APIs were not permitted.
              </p>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
