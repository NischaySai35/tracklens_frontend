import { TrendingUp, BarChart3, Wallet, Menu, X, MessageSquare } from 'lucide-react';
import { useUser } from '../context/UserContext';

type Page = 'expense' | 'analysis' | 'investment' | 'ai';

type SidebarProps = {
  activePage: Page;
  onPageChange: (page: Page) => void;
  isCollapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ activePage, onPageChange, isCollapsed, onToggle }: SidebarProps) {
  const { currentUser } = useUser();

  if (!currentUser) return null;

  const initials = currentUser.name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const navItems = [
    { id: 'expense' as Page, label: 'Expense', icon: Wallet },
    { id: 'analysis' as Page, label: 'Analysis', icon: BarChart3 },
    { id: 'investment' as Page, label: 'Investments', icon: TrendingUp },
    { id: 'ai' as Page, label: 'AI Tips', icon: MessageSquare } // new AI nav item
  ];

  return (
    <>
      {/* Mobile overlay */}
      {!isCollapsed && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onToggle}
        />
      )}
      
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        bg-white border-r border-gray-200
        flex flex-col
        transition-all duration-300 ease-in-out
        ${isCollapsed ? '-translate-x-full lg:translate-x-0' : 'translate-x-0'}
        ${isCollapsed ? 'w-0 lg:w-14' : 'w-56 lg:w-64'}
        ${isCollapsed ? 'p-0 lg:p-1.5' : 'p-2 lg:p-3'}
      `}>
        {/* Toggle button */}
        <button
          onClick={onToggle}
          className="absolute -right-3 top-3 lg:relative lg:right-0 lg:top-0 bg-white border border-gray-200 rounded-full p-1 shadow-sm hover:bg-gray-50 transition-colors z-10 mb-1.5 lg:mb-2"
        >
          {isCollapsed ? (
            <Menu className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-gray-600" />
          ) : (
            <X className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-gray-600" />
          )}
        </button>

        {!isCollapsed && (
          <>
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-2 lg:p-3 border border-emerald-100 mb-3 lg:mb-4">
              <div className="flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 bg-emerald-500 rounded-full text-white text-sm lg:text-base font-bold mb-2 lg:mb-3 mx-auto">
                {initials}
              </div>
              <div className="text-center">
                <h3 className="text-[10px] lg:text-xs font-semibold text-gray-800 mb-0.5 lg:mb-1 truncate">{currentUser.name}</h3>
                <p className="text-[9px] lg:text-[10px] text-gray-600 mb-0.5 truncate">{currentUser.email}</p>
                <p className="text-[8px] lg:text-[10px] text-gray-500 truncate">{currentUser.phone}</p>
              </div>
            </div>

            <nav className="flex flex-col gap-1 lg:gap-1.5">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onPageChange(item.id);
                      // Auto-collapse on mobile after selection
                      if (window.innerWidth < 1024) {
                        onToggle();
                      }
                    }}
                    className={`flex items-center gap-1.5 lg:gap-2 px-2 lg:px-3 py-1.5 lg:py-2 rounded-lg text-[10px] lg:text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </>
        )}

        {/* Collapsed view - just icons */}
        {isCollapsed && (
          <nav className="flex flex-col gap-1.5 lg:gap-2 pt-8 lg:pt-10">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onPageChange(item.id)}
                  className={`flex items-center justify-center p-1.5 lg:p-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                  title={item.label}
                >
                  <Icon className="w-4 h-4 lg:w-5 lg:h-5" />
                </button>
              );
            })}
          </nav>
        )}
      </aside>
    </>
  );
}