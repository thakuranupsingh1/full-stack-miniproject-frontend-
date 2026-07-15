import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import APITester from './pages/APITester';
import Collections from './pages/Collections';
import History from './pages/History';

export default function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [testerRequest, setTesterRequest] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <Dashboard
            setCurrentPage={setCurrentPage}
            setTesterRequest={setTesterRequest}
          />
        );
      case 'tester':
        return (
          <APITester
            testerRequest={testerRequest}
            setTesterRequest={setTesterRequest}
          />
        );
      case 'collections':
        return (
          <Collections
            setTesterRequest={setTesterRequest}
            setCurrentPage={setCurrentPage}
          />
        );
      case 'history':
        return (
          <History
            setTesterRequest={setTesterRequest}
            setCurrentPage={setCurrentPage}
          />
        );
      default:
        return (
          <Dashboard
            setCurrentPage={setCurrentPage}
            setTesterRequest={setTesterRequest}
          />
        );
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}
