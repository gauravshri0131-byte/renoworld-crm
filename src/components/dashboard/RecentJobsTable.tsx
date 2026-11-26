import React from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { JobRecord } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { ServicePill } from '../common/ServicePill';
import { PriorityBadge } from '../common/PriorityBadge';

interface RecentJobsTableProps {
  jobs: JobRecord[];
  onSelectJob: (job: JobRecord) => void;
  onViewAll?: () => void;
}

export const RecentJobsTable: React.FC<RecentJobsTableProps> = ({
  jobs,
  onSelectJob,
  onViewAll,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-subtle overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Recent Active Jobs
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any row to open the 360° Master ID Lifecycle Inspector
          </p>
        </div>
        <button
          onClick={onViewAll}
          className="text-xs text-slate-500 hover:text-slate-900 font-medium transition cursor-pointer"
        >
          view all
        </button>
      </div>

      {/* Table Element */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600 border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-medium uppercase tracking-wider text-[11px]">
              <th className="py-3.5 px-4 font-semibold">
                <div className="flex items-center gap-1.5 cursor-pointer">
                  <span>Master ID</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 font-semibold">Pipeline Status</th>
              <th className="py-3.5 px-4 font-semibold">Job ID</th>
              <th className="py-3.5 px-4 font-semibold">Branch Location</th>
              <th className="py-3.5 px-4 font-semibold">Service Type</th>
              <th className="py-3.5 px-4 font-semibold">Priority</th>
              <th className="py-3.5 px-4 font-semibold">Updated On</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.length > 0 ? (
              jobs.map((job) => (
                <tr
                  key={job.masterId}
                  onClick={() => onSelectJob(job)}
                  className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                >
                  {/* Column 1: Master ID (Mono Bold) */}
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900 group-hover:text-blue-600 transition flex items-center gap-1.5">
                    <span>{job.masterId}</span>
                    <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 text-blue-500 transition-opacity" />
                  </td>

                  {/* Column 2: Pipeline Status Chevron Banner */}
                  <td className="py-3.5 px-4">
                    <StatusBadge status={job.currentStatus} variant="chevron" />
                  </td>

                  {/* Column 3: Secondary ID Tag */}
                  <td className="py-3.5 px-4 font-mono text-slate-600 tabular-nums">
                    {job.masterId}
                  </td>

                  {/* Column 4: Branch Location */}
                  <td className="py-3.5 px-4 font-medium text-slate-800">
                    {job.branchName}
                  </td>

                  {/* Column 5: Service Type Pill */}
                  <td className="py-3.5 px-4">
                    <ServicePill service={job.serviceType} />
                  </td>

                  {/* Column 6: Priority Pill */}
                  <td className="py-3.5 px-4">
                    <PriorityBadge priority={job.priority} />
                  </td>

                  {/* Column 7: Updated On / Stage Tag */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        job.updatedOn === 'Delayed'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : job.updatedOn === 'Inspection'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : job.updatedOn === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      }`}
                    >
                      {job.updatedOn || 'In Progress'}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-1">
                    <p className="text-xs font-medium text-slate-600">No active jobs found</p>
                    <p className="text-[11px] text-slate-400">Click &quot;Log New Job&quot; in the Master Register to create your first project.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
