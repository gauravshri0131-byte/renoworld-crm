import React, { useState } from 'react';
import { X, Users, ShieldCheck, CheckCircle2, Cloud } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { UserRole } from '../../types';

interface TeamAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeamAccessModal: React.FC<TeamAccessModalProps> = ({ isOpen, onClose }) => {
  const { teamMembers, firebaseUser, assignedRole, updateTeamMemberRole } = useAuth();
  const { showToast } = useToast();
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  if (!isOpen) return null;

  const isAdmin = assignedRole === 'SUPER_ADMIN';

  const handleRoleChange = async (uid: string, newRole: UserRole) => {
    setUpdatingUid(uid);
    try {
      await updateTeamMemberRole(uid, newRole);
      showToast('Team Role Updated', 'Access permissions synced across cloud immediately.', 'success');
    } catch (err) {
      showToast(
        'Role Update Failed',
        err instanceof Error ? err.message : 'Only Super Admin can change member roles.',
        'error'
      );
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0F172A] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-sky-400" />
            <div>
              <h3 className="text-sm font-bold">Team Cloud Access &amp; Roles</h3>
              <p className="text-[11px] text-slate-300">
                All listed accounts sync the same live Renoworld CRM cloud workspace
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>

        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-600" />
              <span>
                Team members can sign up on the login screen with their own email or Google account to join automatically.
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {teamMembers.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No team profiles loaded yet.
              </div>
            ) : (
              teamMembers.map((member) => {
                const isSelf = member.uid === firebaseUser?.uid;
                return (
                  <div
                    key={member.uid}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50/70 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-xs flex-shrink-0">
                        {member.avatarText}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {member.name}
                          </span>
                          {isSelf && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 text-[10px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" /> You
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono truncate">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      {isAdmin && !isSelf ? (
                        <select
                          value={member.role}
                          disabled={updatingUid === member.uid}
                          onChange={(e) => handleRoleChange(member.uid, e.target.value as UserRole)}
                          className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                        >
                          <option value="SUPER_ADMIN">Super Admin / Director</option>
                          <option value="OPS_MANAGER">Operations Manager</option>
                          <option value="FIELD_ENGINEER">Field Engineer / Supervisor</option>
                          <option value="ACCOUNTS">Accounts &amp; Billing Officer</option>
                        </select>
                      ) : (
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
                          {member.roleTitle}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
