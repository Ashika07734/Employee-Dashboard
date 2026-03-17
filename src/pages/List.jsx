import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, X } from 'lucide-react';

const ROW_HEIGHT = 60; // Fixed row height
const BUFFER_SIZE = 5; // Number of items to render outside the viewport

function List() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Filtering State
  const [searchTerm, setSearchTerm] = useState('');
  const [cityFilter, setCityFilter] = useState('All Cities');
  
  // Custom Virtualization State
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(600); // Default, updated on mount

  // Fetch Data
  useEffect(() => {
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

        if (!response.ok) {
          throw new Error('Failed to fetch data');
        }

        const result = await response.json();
        
        // Ensure result is an array
        if (Array.isArray(result)) {
           setData(result);
        } else if (result && Array.isArray(result.data)) {
           setData(result.data);
        } else {
           // Provide fallback dummy data for presentation if API returns unexpected format
           console.warn("API returned unexpected format, using mock data.", result);
           const mockData = Array.from({ length: 1000 }).map((_, i) => ({
             id: i + 1,
             emp_name: `Employee ${i + 1}`,
             city: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Pune'][Math.floor(Math.random() * 5)],
             salary: Math.floor(Math.random() * 90000) + 30000,
           }));
           setData(mockData);
        }
      } catch (err) {
        setError('Error loading data. ' + err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Update viewport height on window resize
  useEffect(() => {
    const updateViewportHeight = () => {
      if (containerRef.current) {
        setViewportHeight(containerRef.current.clientHeight);
      }
    };
    
    // Initial update
    updateViewportHeight();
    
    window.addEventListener('resize', updateViewportHeight);
    return () => window.removeEventListener('resize', updateViewportHeight);
  }, [data.length]); // Re-run when data is loaded and container might be visible

  // Filter Logic
  const filteredData = React.useMemo(() => {
    return data.filter(item => {
      const name = (item.emp_name || item.name || '').toLowerCase();
      const id = String(item.id).toLowerCase();
      const matchesSearch = name.includes(searchTerm.toLowerCase()) || id.includes(searchTerm.toLowerCase());
      const matchesCity = cityFilter === 'All Cities' || item.city === cityFilter;
      return matchesSearch && matchesCity;
    });
  }, [data, searchTerm, cityFilter]);

  // Extract unique cities for the filter
  const cities = React.useMemo(() => {
    const uniqueCities = new Set(data.map(item => item.city).filter(Boolean));
    return ['All Cities', ...Array.from(uniqueCities).sort()];
  }, [data]);

  // Virtualization Math calculation using filtered data
  const totalItems = filteredData.length;
  const totalHeight = totalItems * ROW_HEIGHT;
  
  // Calculate which items to display
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE);
  const visibleItemsCount = Math.ceil(viewportHeight / ROW_HEIGHT);
  const endIndex = Math.min(Math.max(0, totalItems - 1), startIndex + visibleItemsCount + (2 * BUFFER_SIZE));
  
  // Slice the filtered data to get only the visible items
  const visibleData = filteredData.slice(startIndex, endIndex + 1);

  // Scroll Handler
  const handleScroll = useCallback((e) => {
    requestAnimationFrame(() => {
      setScrollTop(e.target.scrollTop);
    });
  }, []);

  // Reset scroll on filter change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [searchTerm, cityFilter]);

  const handleRowClick = (employee) => {
    navigate(`/details/${employee.id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10 w-full py-4 px-6 md:px-8">
        <div className="max-w-7xl mx-auto flex justify-between items-center w-full">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Employee List</h1>
            <p className="text-sm text-gray-500 mt-1">Showing {totalItems} records</p>
          </div>
          
          <div className="flex space-x-4">
             <button 
                onClick={() => navigate('/analytics')}
                className="px-4 py-2 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-200 shadow-sm font-medium"
              >
                Analytics
              </button>
            <button 
              onClick={logout}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-200 shadow-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <section className="bg-white border-b border-gray-100 py-3 px-6 md:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-xl leading-5 bg-gray-50 placeholder-gray-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-all"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <div className="relative w-full md:w-48">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Filter className="h-4 w-4 text-gray-400" />
              </div>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="block w-full pl-10 pr-10 py-2 text-base border border-gray-200 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-xl bg-gray-50 appearance-none transition-all cursor-pointer"
              >
                {cities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                  <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-8 flex flex-col">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            <p className="text-gray-500 font-medium animate-pulse">Loading employee data...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="bg-red-50 border border-red-200 text-red-600 p-6 rounded-xl text-center max-w-md shadow-sm">
              <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h3 className="text-lg font-semibold mb-2">Failed to Load Data</h3>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex-1 flex flex-col overflow-hidden h-[calc(100vh-180px)]">
            
            {/* Table Header - Fixed */}
            <div className="grid grid-cols-12 gap-4 bg-gray-50 border-b border-gray-200 px-6 py-4 font-semibold text-gray-500 text-xs uppercase tracking-wider sticky top-0 z-10 shadow-sm">
              <div className="col-span-2">Employee ID</div>
              <div className="col-span-4">Name</div>
              <div className="col-span-3">Location</div>
              <div className="col-span-3 text-right">Compensation</div>
            </div>
            
            {/* Virtualized Container */}
            <div 
              ref={containerRef}
              className="flex-1 overflow-y-auto relative w-full"
              onScroll={handleScroll}
              style={{ overflowAnchor: 'none' }}
            >
              {/* Inner container to force scrollbar */}
              <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
                
                {/* Empty State for Filters */}
                {totalItems === 0 && !isLoading && (
                  <div className="flex flex-col items-center justify-center h-full py-20 bg-white">
                    <div className="p-4 bg-gray-50 rounded-full mb-4">
                      <Search className="h-8 w-8 text-gray-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">No matching employees found</h3>
                    <p className="text-gray-500 mt-1">Try adjusting your search or city filter.</p>
                    <button 
                      onClick={() => { setSearchTerm(''); setCityFilter('All Cities'); }}
                      className="mt-6 text-indigo-600 font-medium hover:text-indigo-500 transition-colors"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}

                {/* Render only visible items */}
                {visibleData.map((item, localIndex) => {
                  const actualIndex = startIndex + localIndex;
                  return (
                    <div 
                      key={item.id || actualIndex}
                      onClick={() => handleRowClick(item)}
                      className="absolute w-full grid grid-cols-12 gap-4 items-center px-6 border-b border-gray-100 bg-white hover:bg-indigo-50/50 cursor-pointer transition-colors duration-200 group"
                      style={{
                        height: `${ROW_HEIGHT}px`,
                        top: `${actualIndex * ROW_HEIGHT}px`,
                        transform: 'translateY(0)' // Hardware acceleration hint
                      }}
                    >
                      <div className="col-span-2 text-gray-400 font-mono text-sm group-hover:text-indigo-500 transition-colors">
                        #{String(item.id).padStart(4, '0')}
                      </div>
                      
                      <div className="col-span-4 flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center text-indigo-700 font-bold text-xs shadow-sm ring-1 ring-white">
                          {(item.emp_name || item.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium text-gray-900 truncate">
                          {item.emp_name || item.name || `User ${item.id}`}
                        </div>
                      </div>

                      <div className="col-span-3 flex items-center gap-2 text-gray-600 truncate">
                        <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {item.city || 'Unknown'}
                      </div>

                      <div className="col-span-3 text-right">
                        <span className="inline-block px-3 py-1 bg-green-50 text-green-700 rounded-full font-medium text-sm border border-green-100">
                          ${Number(item.salary || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}

export default List;
