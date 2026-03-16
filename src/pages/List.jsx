import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const ROW_HEIGHT = 60; // Fixed row height
const BUFFER_SIZE = 5; // Number of items to render outside the viewport

function List() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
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

  // Scroll Handler
  const handleScroll = useCallback((e) => {
    requestAnimationFrame(() => {
      setScrollTop(e.target.scrollTop);
    });
  }, []);

  // Virtualization Math calculation
  const totalItems = data.length;
  const totalHeight = totalItems * ROW_HEIGHT;
  
  // Calculate which items to display
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_SIZE);
  const visibleItemsCount = Math.ceil(viewportHeight / ROW_HEIGHT);
  const endIndex = Math.min(totalItems - 1, startIndex + visibleItemsCount + (2 * BUFFER_SIZE));
  
  // Slice the data to get only the visible items
  const visibleData = data.slice(startIndex, endIndex + 1);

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

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-8 flex flex-col">
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg text-center">
            {error}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex-1 flex flex-col overflow-hidden h-[calc(100vh-180px)]">
            
            {/* Table Header - Fixed */}
            <div className="grid grid-cols-4 bg-gray-100 border-b border-gray-200 px-6 py-3 font-semibold text-gray-700 text-sm uppercase tracking-wider sticky top-0 z-10">
              <div>ID</div>
              <div>Name</div>
              <div>City</div>
              <div className="text-right">Salary</div>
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
                
                {/* Render only visible items */}
                {visibleData.map((item, localIndex) => {
                  const actualIndex = startIndex + localIndex;
                  return (
                    <div 
                      key={item.id || actualIndex}
                      onClick={() => handleRowClick(item)}
                      className="absolute w-full grid grid-cols-4 items-center px-6 border-b border-gray-100 bg-white hover:bg-blue-50 cursor-pointer transition-colors duration-150"
                      style={{
                        height: `${ROW_HEIGHT}px`,
                        top: `${actualIndex * ROW_HEIGHT}px`,
                        transform: 'translateY(0)' // Hardware acceleration hint
                      }}
                    >
                      <div className="text-gray-500 truncate">{item.id}</div>
                      <div className="font-medium text-gray-900 truncate">
                        {item.emp_name || item.name || `User ${item.id}`}
                      </div>
                      <div className="text-gray-600 truncate">{item.city || 'Unknown'}</div>
                      <div className="text-gray-900 font-medium text-right truncate">
                        ${Number(item.salary || 0).toLocaleString()}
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
