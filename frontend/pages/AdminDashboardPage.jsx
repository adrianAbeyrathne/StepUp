import React from 'react';
import { useAuth } from '../context/AuthContext';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const currentUser = user ||
    JSON.parse(localStorage.getItem('currentUser') || '{}');

  const totalUsers = (() => {
    try {
      return JSON.parse(
        localStorage.getItem('registeredUsers') || '[]'
      ).length;
    } catch {
      return 0;
    }
  })();

  const totalMaterials = (() => {
    try {
      return JSON.parse(
        localStorage.getItem('uploadedMaterials') || '[]'
      ).length;
    } catch {
      return 0;
    }
  })();

  const totalClassrooms = (() => {
    try {
      return JSON.parse(
        localStorage.getItem('createdClassrooms') || '[]'
      ).length;
    } catch {
      return 0;
    }
  })();

  const pendingVerifications = (() => {
    try {
      const materials = JSON.parse(
        localStorage.getItem('uploadedMaterials') || '[]'
      );
      return materials.filter(
        (m) => m?.status === 'Pending Verification'
      ).length;
    } catch {
      return 0;
    }
  })();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white font-display">
          Admin Dashboard 🛡️
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Platform overview and management.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Total Users</h3>
          <p className="text-3xl font-bold text-blue-600">
            {totalUsers}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Registered users
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Total Materials</h3>
          <p className="text-3xl font-bold text-emerald-600">
            {totalMaterials}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Uploaded materials
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Total Classrooms</h3>
          <p className="text-3xl font-bold text-purple-600">
            {totalClassrooms}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Active classrooms
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Pending Verifications</h3>
          <p className="text-3xl font-bold text-amber-600">
            {pendingVerifications}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Awaiting review
          </p>
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        <a
          href="/admin/moderation"
          className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          Go to Moderation Panel
        </a>
        <a
          href="/admin?tab=analytics"
          className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
        >
          View Analytics
        </a>
      </div>
    </div>
  );
}
