import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { pb, User } from '../lib/pocketbase';

type UserContextType = {
  currentUser: User | null;
  users: User[];
  login: (userId: string) => Promise<void>;
  logout: () => void;
  createUser: (name: string, email: string, phone: string) => Promise<void>;
  loading: boolean;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const records = await pb.collection('users').getFullList({
        sort: '-id',
        requestKey: 'load-users' // Prevent auto-cancellation
      });
      setUsers(records as unknown as User[]);
    } catch (error: any) {
      // Ignore cancellation errors (status 0)
      if (error.status === 0) {
        return; // Request was cancelled, ignore it
      }
      console.error('Error loading users:', error);
      // Set empty array on error so app can still function
      setUsers([]);
      if (error.status === 400 || error.status === 403 || error.status === 401) {
        console.warn('Users collection may require authentication. Please check PocketBase API rules.');
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (userId: string) => {
    try {
      const record = await pb.collection('users').getOne(userId);
      setCurrentUser(record as User);
    } catch (error) {
      console.error('Error logging in:', error);
    }
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const createUser = async (name: string, email: string, phone: string) => {
    try {
      const userData = await pb.collection('users').create({
        name,
        email,
        phone
      });

      // Create user income record
      await pb.collection('user_income').create({
        user_id: userData.id,
        total_income: 0,
        updated_at: new Date().toISOString().split('T')[0]
      });

      setCurrentUser(userData as User);
      await loadUsers();
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  };

  return (
    <UserContext.Provider value={{ currentUser, users, login, logout, createUser, loading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}