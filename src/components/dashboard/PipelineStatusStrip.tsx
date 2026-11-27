import React from 'react';

interface StageCount {
  stage: string;
  count: number;
}

interface PipelineStatusStripProps {
  stages: StageCount[];
  selectedStage?: string | null;
  onSelectStage?: (stage: string | null) => void;
}

export const PipelineStatusStrip: React.FC<PipelineStatusStripProps> = ({
  stages,
  selectedStage,
  onSelectStage,
}) => {
  const getStageDotColor = (stage: string) => {
    switch (stage) {
      case 'New':
        return 'bg-slate-400';
      case 'Quotation Sent':
        return 'bg-sky-500';
      case 'Approval Pending':
        return 'bg-amber-400';
      case 'Approved':
        return 'bg-teal-500';
      case 'PO Received':
        return 'bg-blue-500';
      case 'Work In Progress':
        return 'bg-indigo-500';
      case 'Completed':
        return 'bg-teal-600';
      case 'Invoice Raised':
        return 'bg-purple-500';
      case 'Part Payment':
        return 'bg-amber-500';
      case 'Payment Received':
      case 'Closed':
        return 'bg-emerald-500';
      case 'Cancelled':
        return 'bg-rose-500';
      default:
        return 'bg-slate-400';
    }
  };

  const totalJobsCount = stages.reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 shadow-subtle">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            12-Stage Operational Pipeline Breakdown
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono font-medium">
            {totalJobsCount} Total Jobs
          </span>
        </div>
        {selectedStage && (
          <button
            onClick={() => onSelectStage?.(null)}
            className="text-[11px] text-blue-600 hover:text-blue-800 font-medium transition cursor-pointer"
          >
            Clear Filter (Show All)
          </button>
        )}
      </div>

      {/* Horizontal Scrollable Stage Badges */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {stages.map((item) => {
          const isSelected = selectedStage === item.stage;
          const dotColor = getStageDotColor(item.stage);

          return (
            <button
              key={item.stage}
              onClick={() => onSelectStage?.(isSelected ? null : item.stage)}
              className={`flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 border-slate-900 text-white font-medium shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100/60'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${dotColor}`} />
              <span className="truncate">{item.stage}</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.2 rounded font-semibold tabular-nums ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
