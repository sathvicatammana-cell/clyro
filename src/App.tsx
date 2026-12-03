import React, { useState, useEffect } from 'react';
import { api, authStorage } from './services/api';
import { User } from './types';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [pageState, setPageState] = useState<'landing' | 'signin' | 'signup'>('landing');
  const [initializing, setInitializing] = useState(true);

  // Check persistent login session on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = authStorage.getToken();
      if (token) {
        try {
          const user = await api.getMe();
          setCurrentUser(user);
        } catch {
          authStorage.clearToken();
          setCurrentUser(null);
        }
      }
      setInitializing(false);
    };

    initAuth();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setPageState('landing');
  };

  const handleLogout = async () => {
    await api.logout();
    setCurrentUser(null);
    setPageState('landing');
  };

  const handleQuickDemoAccess = async () => {
    try {
      try {
        const res = await api.login({ username: 'demouser', password: 'Password@123' });
        setCurrentUser(res.user);
      } catch {
        const res = await api.signup({
          full_name: 'Demo Cloud Admin',
          username: 'demouser',
          email: 'admin@clyro-cloud.io',
          phone: '+91 98765 43210',
          password: 'Password@123',
          confirm_password: 'Password@123',
          location: 'India',
        });
        setCurrentUser(res.user);
      }
    } catch (e) {
      console.error(e);
      setPageState('signin');
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#131921] flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 rounded-xl bg-[#ff9900] flex items-center justify-center text-slate-950 font-black animate-pulse shadow-lg mb-4">
          <span className="text-xl">C</span>
        </div>
        <p className="text-sm font-bold tracking-wider text-slate-200 uppercase">
          Initializing CLYRO...
        </p>
        <p className="text-xs text-slate-400 mt-1">Cloud Cost. Smarter Decisions.</p>
      </div>
    );
  }

  // If user is authenticated, render protected Dashboard
  if (currentUser) {
    return <Dashboard user={currentUser} onLogout={handleLogout} />;
  }

  // If not authenticated, route between Landing, Sign In, and Sign Up
  if (pageState === 'signin' || pageState === 'signup') {
    return (
      <AuthPage
        initialMode={pageState}
        onSuccess={handleLoginSuccess}
        onBackToLanding={() => setPageState('landing')}
      />
    );
  }

  return (
    <LandingPage
      onGetStarted={() => setPageState('signup')}
      onSignIn={() => setPageState('signin')}
      onQuickDemo={handleQuickDemoAccess}
    />
  );
}

export default App;
