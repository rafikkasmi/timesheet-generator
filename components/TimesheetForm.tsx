'use client';

import { useState, FormEvent } from 'react';
import { Loader2, Send } from 'lucide-react';
import { TimesheetData } from '@/app/page';
import { generateTimesheet } from '@/app/actions/generateTimesheet';

interface TimesheetFormProps {
  onTimesheetGenerated: (data: TimesheetData[]) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export default function TimesheetForm({
  onTimesheetGenerated,
  isLoading,
  setIsLoading,
}: TimesheetFormProps) {
  const [gitlabToken, setGitlabToken] = useState('');
  const [gitlabUsername, setGitlabUsername] = useState('');
  const [month, setMonth] = useState('');
  const [fallbackTasks, setFallbackTasks] = useState('Code review, documentation, and planning');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      // Validate inputs
      if (!gitlabToken || !gitlabUsername || !month) {
        throw new Error('Please fill in all required fields');
      }

      // Call server action to generate timesheet
      const result = await generateTimesheet({
        gitlabToken,
        gitlabUsername,
        month,
        fallbackTasks,
      });

      if (result.success && result.timesheet) {
        onTimesheetGenerated(result.timesheet);
      } else {
        throw new Error(result.error || 'Failed to generate timesheet');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate timesheet');
      console.error('Error generating timesheet:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* GitLab Token */}
      <div>
        <label htmlFor="token" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          GitLab Personal Access Token *
        </label>
        <input
          type="password"
          id="token"
          value={gitlabToken}
          onChange={(e) => setGitlabToken(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          placeholder="glpat-xxxxxxxxxxxxxxxxxxxx"
          required
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Create a token with <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">read_api</code> scope
        </p>
      </div>

      {/* GitLab Username */}
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          GitLab Username *
        </label>
        <input
          type="text"
          id="username"
          value={gitlabUsername}
          onChange={(e) => setGitlabUsername(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          placeholder="your-username"
          required
        />
      </div>

      {/* Month Picker */}
      <div>
        <label htmlFor="month" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Month *
        </label>
        <input
          type="month"
          id="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
          required
        />
      </div>

      {/* Fallback Tasks */}
      <div>
        <label htmlFor="fallback" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Fallback Tasks Hint
        </label>
        <textarea
          id="fallback"
          value={fallbackTasks}
          onChange={(e) => setFallbackTasks(e.target.value)}
          rows={3}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
          placeholder="e.g., Code review, documentation, planning..."
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          AI will use this as inspiration and link it to your actual commits and projects (weekends excluded)
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium rounded-lg transition-colors duration-200 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Generating Timesheet...
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            Generate Timesheet
          </>
        )}
      </button>
    </form>
  );
}
