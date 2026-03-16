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
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10 px-4">
      <div className="max-w-6xl w-full">
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => navigate('/list')}
            className="p-2 bg-white rounded-full shadow-sm border border-gray-200 hover:bg-gray-50 transition"
          >
            <ArrowLeft size={24} className="text-gray-700" />
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Data Analytics</h1>
        </div>

        {/* Section 1: Final Merged Audit Images */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Verified Audit Images</h2>
          {auditImages.length === 0 ? (
            <p className="text-gray-500 italic">No verified signatures found. Visit an employee's details page to capture one.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {auditImages.map((img) => (
                <div key={img.id} className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                  <img src={img.src} alt={`Audit for ID ${img.id}`} className="w-full h-auto object-cover" />
                  <div className="p-3 bg-gray-50 border-t border-gray-200">
                    <span className="text-sm font-medium text-gray-700">Emp ID: {img.id}</span>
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
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Average Salary Distribution per City</h2>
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
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Geospatial Mapping</h2>
              <div className="h-[400px] w-full rounded-lg overflow-hidden border border-gray-200">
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
                            <h3 className="font-bold text-gray-900">{stat.city}</h3>
                            <p className="text-sm text-gray-600 mt-1">
                              Avg Salary: ${stat.avgSalary.toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              Employees: {stat.count}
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
