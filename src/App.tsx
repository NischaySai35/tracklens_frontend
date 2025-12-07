import { useState } from 'react';
import { UserProvider, useUser } from './context/UserContext';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { LoginModal } from './components/LoginModal';
import { ExpensePage } from './pages/ExpensePage';
import { AnalysisPage } from './pages/AnalysisPage';
import { InvestmentPage } from './pages/InvestmentPage';
import { AIPage } from './pages/AIPage'; // new
import { ChatbotButton } from './components/ChatbotButton'; // new

type Page = 'expense' | 'analysis' | 'investment' | 'ai'; // add 'ai'

function AppContent() {
  const { currentUser } = useUser();
  const [activePage, setActivePage] = useState<Page>('expense');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true); // Default collapsed

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header 
        onNewUser={() => setShowLoginModal(true)} 
        onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {currentUser ? (
        <div className="flex flex-1 overflow-hidden relative">
          <Sidebar 
            activePage={activePage} 
            onPageChange={setActivePage}
            isCollapsed={isSidebarCollapsed}
            onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          />
          <div className="flex-1 overflow-auto lg:ml-0">
            {activePage === 'expense' && <ExpensePage />}
            {activePage === 'analysis' && <AnalysisPage />}
            {activePage === 'investment' && <InvestmentPage />}
            {activePage === 'ai' && <AIPage />} {/* new route */}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
          <div className="text-center">
            <div className="bg-white rounded-xl lg:rounded-2xl p-6 sm:p-8 lg:p-12 shadow-sm border border-gray-200 max-w-md">
              <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-5 lg:mb-6">
                <svg className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 mb-2 sm:mb-3">Welcome to AI Expense Tracker</h2>
              <p className="text-sm sm:text-base text-gray-600 mb-6 sm:mb-8">
                Manage your expenses, analyze spending patterns, and track investments all in one place.
              </p>
              <button
                onClick={() => setShowLoginModal(true)}
                className="w-full py-2 sm:py-2.5 lg:py-3 px-4 sm:px-5 lg:px-6 bg-emerald-500 text-white text-sm sm:text-base font-medium rounded-lg hover:bg-emerald-600 transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      )}

      {showLoginModal && <LoginModal onClose={() => setShowLoginModal(false)} />}
      {currentUser && <ChatbotButton />} {/* floating chatbot button shown when logged in */}
    </div>
  );
}

function App() {
  return (
    <UserProvider>
      <AppContent />
    </UserProvider>
  );
}

export default App;
