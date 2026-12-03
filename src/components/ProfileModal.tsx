import React from 'react';
import { X, User, Mail, Phone, MapPin, Calendar, Key, ShieldCheck } from 'lucide-react';
import { User as UserType } from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserType;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, user }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      id="profile-modal-backdrop"
    >
      <div
        className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        id="profile-modal-content"
      >
        {/* Header */}
        <div className="bg-[#131921] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <User className="w-5 h-5 text-[#ff9900]" />
            <h3 className="text-base font-bold text-white tracking-tight">User Account Profile</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Content */}
        <div className="p-6 space-y-4">
          <div className="flex items-center space-x-4 pb-4 border-b border-slate-100">
            <div className="w-14 h-14 rounded-full bg-slate-800 text-[#ff9900] font-black text-xl flex items-center justify-center border-2 border-[#ff9900]">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div>
              <h4 className="text-lg font-extrabold text-slate-900">{user?.full_name || 'Cloud Admin'}</h4>
              <p className="text-xs font-mono text-slate-500">@{user?.username || 'admin'}</p>
              <span className="inline-block mt-1 text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                Verified Account
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center space-x-2">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>Email Address:</span>
              </span>
              <span className="font-semibold text-slate-800">{user.email}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center space-x-2">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>Phone:</span>
              </span>
              <span className="font-semibold text-slate-800">{user.phone || 'Not specified'}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>Location:</span>
              </span>
              <span className="font-bold text-slate-900">{user.location || 'India'}</span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-500 flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Joined On:</span>
              </span>
              <span className="font-semibold text-slate-800">
                {new Date(user.created_at || Date.now()).toLocaleDateString([], {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>

          {/* Security Notice */}
          <div className="mt-4 p-3 rounded-lg bg-amber-50/60 border border-amber-200 text-xs text-amber-900 flex items-start space-x-2">
            <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Credential Security</p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Passwords are cryptographically salted and hashed on the server (scrypt). Hashes and tokens are never exposed in UI responses.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold rounded-lg bg-slate-800 text-white hover:bg-slate-900"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
