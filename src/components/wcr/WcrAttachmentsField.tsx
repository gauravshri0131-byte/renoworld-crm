import React, { useState } from 'react';
import { Paperclip, FileText, Image as ImageIcon, Eye, Download, Trash2, Upload, X } from 'lucide-react';
import { WcrAttachment } from '../../types';
import { useToast } from '../../context/ToastContext';

interface WcrAttachmentsFieldProps {
  attachments: WcrAttachment[];
  onChange: (next: WcrAttachment[]) => void;
  title?: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const WcrAttachmentsField: React.FC<WcrAttachmentsFieldProps> = ({
  attachments,
  onChange,
  title = 'WCR Supporting Attachments (Photos & Signed PDFs)',
}) => {
  const { showToast } = useToast();
  const [previewItem, setPreviewItem] = useState<WcrAttachment | null>(null);

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const added: WcrAttachment[] = [];
    for (const file of files) {
      if (file.size > 3 * 1024 * 1024) {
        showToast(
          'Attachment Skipped (Size > 3 MB)',
          `${file.name} exceeds 3 MB local storage limit per file.`,
          'error'
        );
        continue;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      added.push({
        id: `ATT-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        fileName: file.name,
        mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png'),
        sizeBytes: file.size,
        dataBase64: dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    }

    if (added.length > 0) {
      onChange([...attachments, ...added]);
      showToast('Attachments Added', `Attached ${added.length} file(s) to WCR.`, 'success');
    }
    e.target.value = '';
  };

  return (
    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Paperclip className="w-4 h-4 text-teal-600" />
          <span className="text-xs font-bold text-slate-800">{title}</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
            {attachments.length} File{attachments.length === 1 ? '' : 's'}
          </span>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold cursor-pointer transition">
          <Upload className="w-3.5 h-3.5" />
          <span>Attach PDFs / Photos</span>
          <input
            type="file"
            accept="application/pdf,image/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />
        </label>
      </div>

      {attachments.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {attachments.map((att) => {
            const isImage = att.mimeType.startsWith('image/');
            return (
              <div
                key={att.id}
                className="flex items-center justify-between gap-2 p-2 bg-white border border-slate-200 rounded-lg"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isImage ? (
                    <img
                      src={att.dataBase64}
                      alt={att.fileName}
                      className="w-9 h-9 rounded object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{att.fileName}</p>
                    <p className="text-[10px] text-slate-500 flex items-center gap-1">
                      {isImage ? <ImageIcon className="w-2.5 h-2.5" /> : <FileText className="w-2.5 h-2.5" />}
                      <span>{formatBytes(att.sizeBytes)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(att)}
                    className="p-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                    title="Preview Attachment"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={att.dataBase64}
                    download={att.fileName}
                    className="p-1 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded"
                    title="Download Attachment"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onChange(attachments.filter((a) => a.id !== att.id))}
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    title="Remove Attachment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          No photos or signed WCR PDFs attached yet. Upload site photos or signed scan copies above.
        </p>
      )}

      {/* Lightbox Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-[70] bg-slate-900/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold truncate">{previewItem.fileName}</span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-slate-100">
              {previewItem.mimeType.startsWith('image/') ? (
                <img
                  src={previewItem.dataBase64}
                  alt={previewItem.fileName}
                  className="max-w-full max-h-[72vh] object-contain rounded shadow"
                />
              ) : (
                <iframe
                  src={previewItem.dataBase64}
                  title={previewItem.fileName}
                  className="w-full h-[72vh] rounded border border-slate-300 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
