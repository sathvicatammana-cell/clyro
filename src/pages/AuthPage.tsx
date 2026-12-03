import React, { useState } from 'react';
import { Cloud, Lock, User, Mail, Phone, MapPin, AlertCircle, ArrowLeft, Check, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { User as UserType } from '../types';

interface AuthPageProps {
  initialMode: 'signin' | 'signup';
  onSuccess: (user: UserType) => void;
  onBackToLanding: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode, onSuccess, onBackToLanding }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);

  // Sign In Form
  const [signInUsername, setSignInUsername] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  // Sign Up Form
  const [fullName, setFullName] = useState('');
  const [signUpUsername, setSignUpUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [location, setLocation] = useState('India'); // Default India as requested

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.login({
        username: signInUsername,
        password: signInPassword,
      });
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Sign Up
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (signUpPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (signUpPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.signup({
        full_name: fullName,
        username: signUpUsername,
        email,
        phone,
        password: signUpPassword,
        confirm_password: confirmPassword,
        location,
      });
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Account Helper
  const handleQuickDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      // Attempt login with pre-seeded demo or create on-the-fly
      try {
        const res = await api.login({ username: 'demouser', password: 'Password@123' });
        onSuccess(res.user);
        return;
      } catch {
        // Create demo account if not exists
        const res = await api.signup({
          full_name: 'Demo Cloud Admin',
          username: 'demouser',
          email: 'admin@clyro-cloud.io',
          phone: '+91 98765 43210',
          password: 'Password@123',
          confirm_password: 'Password@123',
          location: 'India',
        });
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Quick demo access failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8" id="auth-page-container">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <button
          onClick={onBackToLanding}
          className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 mb-4 transition-colors"
          id="back-to-landing-btn"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to CLYRO Overview
        </button>

        <div className="flex items-center justify-center space-x-3">
          <div className="w-12 h-12 rounded-xl bg-[#ff9900] flex items-center justify-center text-slate-950 font-black shadow-md">
            <Cloud className="w-7 h-7 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-950 tracking-tight">CLYRO</h1>
            <p className="text-xs text-slate-500 font-medium">Cloud Cost. Smarter Decisions.</p>
          </div>
        </div>

        <h2 className="mt-4 text-center text-xl font-extrabold text-slate-900">
          {mode === 'signin' ? 'Sign in to your account' : 'Create your CLYRO account'}
        </h2>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-md rounded-xl sm:px-10 border border-slate-200">
          {/* Quick Demo Button */}
          <div className="mb-5 pb-5 border-b border-slate-100">
            <button
              type="button"
              id="quick-demo-access-btn"
              onClick={handleQuickDemoLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs flex items-center justify-center space-x-2 transition-colors shadow-2xs"
            >
              <Sparkles className="w-4 h-4 text-[#ff9900]" />
              <span>Instant One-Click Demo Access</span>
            </button>
          </div>

          {error && (
            <div
              className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2"
              id="auth-error-message"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'signin' ? (
            /* SIGN IN FORM */
            <form onSubmit={handleSignIn} className="space-y-4" id="signin-form">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Username
                </label>
                <div className="mt-1 relative rounded-md shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    id="signin-username-input"
                    required
                    value={signInUsername}
                    onChange={(e) => setSignInUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff9900] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Password
                </label>
                <div className="mt-1 relative rounded-md shadow-xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="password"
                    id="signin-password-input"
                    required
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff9900] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  id="signin-submit-btn"
                  disabled={loading}
                  className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-extrabold text-slate-950 bg-[#ff9900] hover:bg-[#e68a00] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#ff9900] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </button>
              </div>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-500">Don&apos;t have an account? </span>
                <button
                  type="button"
                  id="switch-to-signup-btn"
                  onClick={() => {
                    setError(null);
                    setMode('signup');
                  }}
                  className="text-xs font-bold text-[#ff9900] hover:text-[#d97f00] hover:underline"
                >
                  Create Account
                </button>
              </div>
            </form>
          ) : (
            /* SIGN UP FORM */
            <form onSubmit={handleSignUp} className="space-y-3.5" id="signup-form">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  id="signup-fullname-input"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Username
                </label>
                <input
                  type="text"
                  id="signup-username-input"
                  required
                  value={signUpUsername}
                  onChange={(e) => setSignUpUsername(e.target.value)}
                  placeholder="Choose a unique username"
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                    Email
                  </label>
                  <input
                    type="email"
                    id="signup-email-input"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="signup-phone-input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                    Password
                  </label>
                  <input
                    type="password"
                    id="signup-password-input"
                    required
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    id="signup-confirmpassword-input"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider">
                  Location (Default: India)
                </label>
                <input
                  type="text"
                  id="signup-location-input"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="India"
                  className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#ff9900]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  id="signup-submit-btn"
                  disabled={loading}
                  className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-extrabold text-slate-950 bg-[#ff9900] hover:bg-[#e68a00] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#ff9900] transition-colors disabled:opacity-50"
                >
                  {loading ? 'Creating Account...' : 'Get Started'}
                </button>
              </div>

              <div className="text-center pt-2">
                <span className="text-xs text-slate-500">Already have an account? </span>
                <button
                  type="button"
                  id="switch-to-signin-btn"
                  onClick={() => {
                    setError(null);
                    setMode('signin');
                  }}
                  className="text-xs font-bold text-[#ff9900] hover:text-[#d97f00] hover:underline"
                >
                  Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
