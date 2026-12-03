import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Bell,
  BellOff,
  User as UserIcon,
  LogOut,
  Sliders,
  AlertTriangle,
  Tag,
  Check,
  Trash2,
  ChevronDown,
  ArrowDown,
} from 'lucide-react';
import { AlertItem, User } from '../types';
import { api } from '../services/api';

interface HeaderProps {
  user: User;
  alerts?: AlertItem[];
  unreadAlertCount: number;
  onAlertsChanged?: () => void;
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenAwsConfig: () => void;
  onOpenAddServices: () => void;
  onScrollToAlerts?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  alerts = [],
  unreadAlertCount,
  onAlertsChanged,
  onLogout,
  onOpenProfile,
  onOpenAwsConfig,
  onOpenAddServices,
  onScrollToAlerts,
}) => {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [alertsDropdownOpen, setAlertsDropdownOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (alertsRef.current && !alertsRef.current.contains(target)) {
        setAlertsDropdownOpen(false);
      }
      if (userRef.current && !userRef.current.contains(target)) {
        setUserDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAlertsDropdownOpen(false);
        setUserDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const scrollToAlertsSection = () => {
    setAlertsDropdownOpen(false);
    if (onScrollToAlerts) {
      onScrollToAlerts();
      return;
    }
    const el =
      document.getElementById('alerts-page-container') ||
      document.getElementById('recent-alerts-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.markAlertRead(id);
      onAlertsChanged?.();
    } catch {
      // ignore
    }
  };

  const handleClearAlert = async (id: string) => {
    try {
      await api.clearAlert(id);
      onAlertsChanged?.();
    } catch {
      // ignore
    }
  };

  const handleClearAll = async () => {
    try {
      await api.clearAllAlerts();
      onAlertsChanged?.();
    } catch {
      // ignore
    }
  };

  return (
    <header className="bg-[#131921] text-white border-b border-slate-800 sticky top-0 z-40 shadow-sm" id="clyro-main-header">
      {/* Top Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Editorial Typography */}
          <div className="flex items-center space-x-6">
            <div
              className="flex items-center space-x-3 text-left focus:outline-none"
              id="clyro-brand-button"
            >
              <div className="w-9 h-9 rounded-md bg-[#FF9900] flex items-center justify-center text-[#131921] font-black shadow-xs">
                <Cloud className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl font-bold tracking-tight text-[#FF9900]">
                    CLYRO
                  </span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenAwsConfig();
                    }}
                    className="inline-flex items-center px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-[#FF9900]/20 text-[#FF9900] border border-[#FF9900]/40 hover:bg-[#FF9900]/30 transition-colors cursor-pointer"
                    title="Data Source: Cloud Budget Dataset (Demo Mode). All values are calculated from active billing records."
                    id="demo-data-badge"
                  >
                    DATA SOURCE: DEMO
                  </span>
                </div>
                <span className="text-[10px] uppercase tracking-[0.2em] opacity-80 font-medium">
                  Cloud Cost. Smarter Decisions.
                </span>
              </div>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center space-x-4">
            {/* Quick Add Services Header Action */}
            <button
              onClick={onOpenAddServices}
              id="header-add-services-btn"
              className="inline-flex items-center px-3.5 py-1.5 text-xs font-bold rounded-md bg-[#FF9900] hover:bg-[#e68a00] text-[#131921] transition-colors shadow-sm cursor-pointer"
            >
              + Add Services
            </button>

            {/* Notification Bell & Popover */}
            <div className="relative" ref={alertsRef}>
              <button
                id="header-notifications-btn"
                onClick={() => {
                  setUserDropdownOpen(false);
                  setAlertsDropdownOpen((prev) => !prev);
                }}
                aria-expanded={alertsDropdownOpen}
                aria-haspopup="true"
                className={`relative p-2 rounded-md transition-colors cursor-pointer ${
                  alertsDropdownOpen
                    ? 'text-white bg-slate-800 ring-1 ring-[#FF9900]/60'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="View Alerts & Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadAlertCount > 0 && (
                  <div className="absolute -top-0.5 -right-0.5 bg-[#FF9900] text-[#131921] text-[10px] font-bold rounded-full min-w-4 h-4 px-1 flex items-center justify-center shadow-xs">
                    {unreadAlertCount}
                  </div>
                )}
              </button>

              {alertsDropdownOpen && (
                <div
                  id="header-notifications-dropdown"
                  className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-800 rounded-xl shadow-2xl border border-slate-200 z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 bg-[#131921] text-white flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Bell className="w-4 h-4 text-[#FF9900]" />
                      <span className="text-xs font-bold uppercase tracking-wider">
                        Alerts & Notifications
                      </span>
                      {unreadAlertCount > 0 && (
                        <span className="bg-[#FF9900] text-[#131921] text-[10px] font-black px-1.5 py-0.5 rounded-full">
                          {unreadAlertCount} unread
                        </span>
                      )}
                    </div>
                    {alerts.length > 0 && (
                      <button
                        onClick={handleClearAll}
                        className="text-[11px] font-semibold text-slate-300 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        Clear All
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {alerts.length === 0 ? (
                      <div className="py-10 px-4 text-center text-slate-500">
                        <BellOff className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="text-xs font-bold text-slate-700">No active alerts</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          All services and AWS rate cards are within normal thresholds.
                        </p>
                      </div>
                    ) : (
                      alerts.map((alert) => {
                        const isHigh = alert.severity === 'HIGH';
                        const isPriceAlert = alert.alert_type === 'PRICE_ALERT';
                        return (
                          <div
                            key={alert.id}
                            className={`px-4 py-3 flex items-start justify-between gap-3 transition-colors ${
                              alert.is_read ? 'bg-white opacity-70' : 'bg-amber-50/40'
                            }`}
                          >
                            <div className="flex items-start space-x-2.5 min-w-0">
                              <div
                                className={`p-1.5 rounded-md shrink-0 mt-0.5 ${
                                  isHigh
                                    ? 'bg-red-600 text-white'
                                    : alert.severity === 'WARNING'
                                    ? 'bg-[#FF9900] text-slate-950'
                                    : 'bg-blue-600 text-white'
                                }`}
                              >
                                {isPriceAlert ? (
                                  <Tag className="w-3.5 h-3.5" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center space-x-1.5">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {alert.title}
                                  </p>
                                  {!alert.is_read && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                                  {alert.message}
                                </p>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  {new Date(alert.created_at).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-1 shrink-0">
                              {!alert.is_read && (
                                <button
                                  onClick={() => handleMarkRead(alert.id)}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                  title="Mark as read"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleClearAlert(alert.id)}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                title="Dismiss alert"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200">
                    <button
                      onClick={scrollToAlertsSection}
                      className="w-full py-1.5 px-3 rounded-md bg-slate-900 hover:bg-slate-800 text-[#FF9900] text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <span>Jump to Alerts Section</span>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={userRef}>
              <button
                id="header-user-menu-btn"
                onClick={() => {
                  setAlertsDropdownOpen(false);
                  setUserDropdownOpen(!userDropdownOpen);
                }}
                className="flex items-center space-x-3 p-1 rounded-md hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer"
              >
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-sm font-semibold text-white leading-tight">
                    {user?.full_name || 'Cloud Admin'}
                  </span>
                  <span className="text-[10px] opacity-60">
                    Region: {user?.location || 'India'}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white border border-slate-600">
                  {user?.full_name
                    ? user.full_name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()
                    : 'CA'}
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400 hidden md:block" />
              </button>

              {userDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white text-slate-800 rounded-lg shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
                  id="user-profile-dropdown"
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-medium text-slate-500">Signed in as</p>
                    <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name || 'Cloud Admin'}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email || 'admin@clyro.io'}</p>
                    <div className="mt-1 inline-flex items-center text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      Location: {user.location || 'India'}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onOpenProfile();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center space-x-2 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-slate-500" />
                    <span>View Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onOpenAwsConfig();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center space-x-2 cursor-pointer"
                  >
                    <Sliders className="w-4 h-4 text-slate-500" />
                    <span>AWS Integration & Demo</span>
                  </button>

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2 font-medium cursor-pointer"
                    id="header-logout-button"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
