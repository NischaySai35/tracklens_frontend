import { UserPlus, Menu } from 'lucide-react';
import { useUser } from '../context/UserContext';

type HeaderProps = {
  onNewUser: () => void;
  onToggleSidebar: () => void;
};

export function Header({ onNewUser, onToggleSidebar }: HeaderProps) {
  const { currentUser, logout } = useUser();

  return (
    <header className="bg-white border-b border-gray-200 px-2 sm:px-3 lg:px-4 py-1.5 lg:py-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-1 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            <Menu className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
          </button>
          <img src="/logo11.png" alt="TrackLens logo" className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12" />
          <h1 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800">AI Expense Tracker</h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3">
          {currentUser ? (
            <>
              <div className="hidden sm:block text-right">
                <div className="text-[10px] lg:text-xs font-medium text-gray-800">{currentUser.name}</div>
                <div className="text-[9px] lg:text-[10px] text-gray-500 truncate max-w-[120px] lg:max-w-[150px]">{currentUser.email}</div>
              </div>
              <button
                onClick={logout}
                className="px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 lg:py-2 text-[10px] sm:text-xs lg:text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="hidden sm:block text-[10px] lg:text-xs text-gray-500">Please select a user or create a new account</div>
          )}
          <button
            onClick={onNewUser}
            className="flex items-center gap-1 sm:gap-1.5 lg:gap-2 px-2 sm:px-3 lg:px-4 py-1 sm:py-1.5 lg:py-2 text-[10px] sm:text-xs lg:text-sm font-medium text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 transition-colors"
          >
            <UserPlus className="w-3 h-3 sm:w-3.5 sm:h-3.5 lg:w-4 lg:h-4" />
            <span className="hidden sm:inline">New User</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </div>
    </header>
  );
}