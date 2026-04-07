import React from 'react';
import { useAuth } from '../context/AuthContext';

export function TutorDashboardPage() {
  const { user } = useAuth();
  const currentUser = user ||
    JSON.parse(localStorage.getItem('currentUser') || '{}');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
          Welcome back, {currentUser?.fullName || currentUser?.name || 'Tutor'}! 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Tutor Dashboard — manage your sessions, materials and students.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">My Sessions</h3>
          <p className="text-3xl font-bold text-primary-600">0</p>
          <p className="text-sm text-gray-500 mt-1">
            Upcoming sessions
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">My Materials</h3>
          <p className="text-3xl font-bold text-emerald-600">0</p>
          <p className="text-sm text-gray-500 mt-1">
            Uploaded materials
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Pending Verifications</h3>
          <p className="text-3xl font-bold text-amber-600">0</p>
          <p className="text-sm text-gray-500 mt-1">
            Materials awaiting review
          </p>
        </div>
      </div>
    </div>
  );
}
