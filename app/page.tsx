'use client';

import { useState } from 'react';
import TimesheetForm from '@/components/TimesheetForm';
import TimesheetPreview from '@/components/TimesheetPreview';
import { Calendar, FileSpreadsheet } from 'lucide-react';

export interface TimesheetData {
  date: string;
  tasks: string;
  totalCommits: number;
  projects: string;
}

export default function Home() {
  const [timesheetData, setTimesheetData] = useState<TimesheetData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center items-center gap-3 mb-4">
            <FileSpreadsheet className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
              GitLab Timesheet Generator
            </h1>
          </div>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Generate AI-powered timesheets from your GitLab activity. Simply enter your credentials,
            select a month, and let AI summarize your work.
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <Calendar className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                Configuration
              </h2>
            </div>
            <TimesheetForm
              onTimesheetGenerated={setTimesheetData}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />
          </div>

          {/* Preview Section */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <FileSpreadsheet className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
                Timesheet Preview
              </h2>
            </div>
            <TimesheetPreview data={timesheetData} isLoading={isLoading} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>
            Powered by DeepSeek AI • Built with Next.js & TailwindCSS
          </p>
        </div>
      </div>
    </main>
  );
}
