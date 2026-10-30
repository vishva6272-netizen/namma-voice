import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Plus,
  Users,
  Package,
  FileText,
  AlertCircle,
  ShieldCheck,
  Send
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { collabApi } from '../services/api';
import { Collaboration, Task, ResourceContribution, TaskStatus, TaskPriority, ResourceType, FulfilmentStatus } from '../types';

export const CollaborationWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const collabId = Number(id);
  const { user } = useAuth();

  const [collab, setCollab] = useState<Collaboration | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('MEDIUM');

  // New Contribution Modal
  const [showContribModal, setShowContribModal] = useState(false);
  const [resType, setResType] = useState<ResourceType>('VOLUNTEER_TIME');
  const [resDesc, setResDesc] = useState('');
  const [resQty, setResQty] = useState('');

  const loadWorkspace = async () => {
    setIsLoading(true);
    try {
      const data = await collabApi.get(collabId);
      setCollab(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load workspace.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (collabId) {
      loadWorkspace();
    }
  }, [collabId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    try {
      await collabApi.createTask(collabId, {
        title: taskTitle.trim(),
        description: taskDesc.trim() || undefined,
        priority: taskPriority,
      });
      setShowTaskModal(false);
      setTaskTitle('');
      setTaskDesc('');
      await loadWorkspace();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateTaskStatus = async (taskId: number, newStatus: TaskStatus) => {
    try {
      await collabApi.updateTask(taskId, { status: newStatus });
      await loadWorkspace();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resDesc.trim()) return;
    try {
      await collabApi.addContribution(collabId, {
        resource_type: resType,
        description: resDesc.trim(),
        quantity_or_hours: resQty.trim() || undefined,
      });
      setShowContribModal(false);
      setResDesc('');
      setResQty('');
      await loadWorkspace();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleUpdateFulfilment = async (contribId: number, status: FulfilmentStatus) => {
    try {
      await collabApi.updateContribution(contribId, { fulfilment_status: status });
      await loadWorkspace();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (isLoading) {
    return <div className="py-24 text-center text-xs text-muted">Loading collaboration workspace...</div>;
  }

  if (error || !collab) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-navy">Workspace Unavailable</h2>
        <p className="text-xs text-muted">{error}</p>
        <Link to="/partner/dashboard" className="text-xs text-teal font-semibold hover:underline">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const tasksByStatus = {
    TODO: collab.tasks?.filter((t) => t.status === 'TODO') || [],
    IN_PROGRESS: collab.tasks?.filter((t) => t.status === 'IN_PROGRESS') || [],
    BLOCKED: collab.tasks?.filter((t) => t.status === 'BLOCKED') || [],
    COMPLETED: collab.tasks?.filter((t) => t.status === 'COMPLETED') || [],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-bordercol pb-6">
        <div>
          <div className="flex items-center space-x-2 text-xs text-muted mb-1">
            <Link to="/partner/collaborations" className="hover:text-navy flex items-center">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Collaborations
            </Link>
            <span>/</span>
            <span className="text-navy font-semibold">Initiative #{collab.id}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
            {collab.title}
          </h1>
          <p className="text-xs text-muted mt-1 max-w-2xl">{collab.objective}</p>
        </div>

        <div className="flex items-center space-x-3">
          {collab.issue_id && (
            <Link
              to={`/issues/${collab.issue_id}`}
              className="px-3 py-1.5 rounded-lg border border-bordercol bg-white text-xs font-semibold text-navy hover:bg-slate-50"
            >
              View Linked Civic Issue
            </Link>
          )}

          <button
            onClick={() => setShowTaskModal(true)}
            className="px-3.5 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light flex items-center space-x-1 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-navy">
            <Users className="w-4 h-4 text-teal" />
            <span>Participating Partner Teams</span>
          </div>
          <div className="space-y-1.5 pt-1">
            {collab.members?.map((m) => (
              <div key={m.id} className="text-xs flex items-center justify-between text-navy">
                <span className="font-medium">{m.organisation_name}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-sage text-forest">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs space-y-2">
          <div className="flex items-center space-x-2 text-xs font-bold text-navy">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Task Completion Rate</span>
          </div>
          <div className="pt-2">
            <div className="flex justify-between text-xs font-semibold mb-1 text-navy">
              <span>{collab.completed_tasks_count} / {collab.tasks_count} Tasks</span>
              <span>
                {collab.tasks_count > 0
                  ? Math.round((collab.completed_tasks_count / collab.tasks_count) * 100)
                  : 0}
                %
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-forest h-2 rounded-full transition-all"
                style={{
                  width: `${
                    collab.tasks_count > 0
                      ? (collab.completed_tasks_count / collab.tasks_count) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-bordercol p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-navy">
              <Package className="w-4 h-4 text-purple-600" />
              <span>Resources & Pledges</span>
            </div>
            <button
              onClick={() => setShowContribModal(true)}
              className="text-[11px] text-teal hover:underline font-semibold"
            >
              + Pledge Resource
            </button>
          </div>
          <p className="text-xs text-muted pt-1">
            {collab.contributions?.length || 0} recorded contributions (materials, tools, volunteer hours).
          </p>
        </div>
      </div>

      {/* Internal Notes (Private to Members) */}
      {collab.internal_notes && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 space-y-1">
          <span className="font-bold flex items-center">
            <FileText className="w-3.5 h-3.5 mr-1 text-amber-700" />
            Internal Coordination Notes (Private Team View)
          </span>
          <p className="leading-relaxed">{collab.internal_notes}</p>
        </div>
      )}

      {/* TASK BOARD (4 COLUMNS: TODO, IN_PROGRESS, BLOCKED, COMPLETED) */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-navy">Initiative Action Board</h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 1. TODO */}
          <div className="bg-slate-50 border border-bordercol rounded-xl p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-bordercol pb-2">
              <span className="text-xs font-bold text-navy">To Do</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                {tasksByStatus.TODO.length}
              </span>
            </div>

            <div className="space-y-2.5 flex-1">
              {tasksByStatus.TODO.map((task) => (
                <div key={task.id} className="bg-white p-3 rounded-lg border border-bordercol shadow-2xs space-y-2">
                  <h4 className="text-xs font-bold text-navy">{task.title}</h4>
                  {task.description && <p className="text-[11px] text-muted line-clamp-2">{task.description}</p>}
                  <div className="pt-2 border-t border-bordercol/50 flex items-center justify-between text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold">{task.priority}</span>
                    <button
                      onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}
                      className="text-teal font-semibold hover:underline"
                    >
                      Start &rarr;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. IN_PROGRESS */}
          <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
              <span className="text-xs font-bold text-emerald-900">In Progress</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {tasksByStatus.IN_PROGRESS.length}
              </span>
            </div>

            <div className="space-y-2.5 flex-1">
              {tasksByStatus.IN_PROGRESS.map((task) => (
                <div key={task.id} className="bg-white p-3 rounded-lg border border-emerald-200 shadow-2xs space-y-2">
                  <h4 className="text-xs font-bold text-navy">{task.title}</h4>
                  {task.description && <p className="text-[11px] text-muted line-clamp-2">{task.description}</p>}
                  <div className="pt-2 border-t border-bordercol/50 flex items-center justify-between text-[10px]">
                    <button
                      onClick={() => handleUpdateTaskStatus(task.id, 'BLOCKED')}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Block
                    </button>
                    <button
                      onClick={() => handleUpdateTaskStatus(task.id, 'COMPLETED')}
                      className="text-emerald-700 font-bold hover:underline"
                    >
                      Complete &check;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. BLOCKED */}
          <div className="bg-rose-50/40 border border-rose-200 rounded-xl p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-rose-200 pb-2">
              <span className="text-xs font-bold text-rose-900">Blocked</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                {tasksByStatus.BLOCKED.length}
              </span>
            </div>

            <div className="space-y-2.5 flex-1">
              {tasksByStatus.BLOCKED.map((task) => (
                <div key={task.id} className="bg-white p-3 rounded-lg border border-rose-200 shadow-2xs space-y-2">
                  <h4 className="text-xs font-bold text-navy">{task.title}</h4>
                  {task.description && <p className="text-[11px] text-muted line-clamp-2">{task.description}</p>}
                  <div className="pt-2 border-t border-bordercol/50 flex items-center justify-between text-[10px]">
                    <button
                      onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}
                      className="text-teal font-semibold hover:underline"
                    >
                      Resume
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. COMPLETED */}
          <div className="bg-sage/40 border border-sage-dark/40 rounded-xl p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-sage-dark/30 pb-2">
              <span className="text-xs font-bold text-forest">Completed</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-sage text-forest">
                {tasksByStatus.COMPLETED.length}
              </span>
            </div>

            <div className="space-y-2.5 flex-1">
              {tasksByStatus.COMPLETED.map((task) => (
                <div key={task.id} className="bg-white p-3 rounded-lg border border-bordercol shadow-2xs space-y-2 opacity-85">
                  <h4 className="text-xs font-bold text-navy line-through">{task.title}</h4>
                  <div className="pt-1 flex items-center justify-between text-[10px] text-emerald-700 font-semibold">
                    <span>&check; Done</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* RESOURCE CONTRIBUTIONS LIST */}
      <div className="bg-white rounded-2xl border border-bordercol p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-bordercol pb-4">
          <h3 className="font-bold text-navy text-sm">Coordinated Resource Pledges</h3>
          <button
            onClick={() => setShowContribModal(true)}
            className="text-xs text-forest font-semibold hover:underline"
          >
            + Record Contribution
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-bordercol text-muted font-semibold">
                <th className="py-2.5">Contributor</th>
                <th className="py-2.5">Resource Type</th>
                <th className="py-2.5">Description</th>
                <th className="py-2.5">Quantity / Hours</th>
                <th className="py-2.5">Fulfilment</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-bordercol/60">
              {collab.contributions?.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3 font-semibold text-navy">
                    {c.contributor_org_name || c.contributor_user_name || 'Community Member'}
                  </td>
                  <td className="py-3 font-medium text-teal">{c.resource_type}</td>
                  <td className="py-3 text-muted">{c.description}</td>
                  <td className="py-3 font-medium">{c.quantity_or_hours || '-'}</td>
                  <td className="py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.fulfilment_status === 'VERIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : c.fulfilment_status === 'DELIVERED'
                          ? 'bg-teal-100 text-teal-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {c.fulfilment_status}
                    </span>
                  </td>
                  <td className="py-3 text-right space-x-1">
                    {c.fulfilment_status === 'PLEDGED' && (
                      <button
                        onClick={() => handleUpdateFulfilment(c.id, 'DELIVERED')}
                        className="text-[10px] text-teal font-semibold hover:underline"
                      >
                        Mark Delivered
                      </button>
                    )}
                    {c.fulfilment_status === 'DELIVERED' && (
                      <button
                        onClick={() => handleUpdateFulfilment(c.id, 'VERIFIED')}
                        className="text-[10px] text-emerald-700 font-semibold hover:underline"
                      >
                        Verify &check;
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Task Creation Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Create Collaboration Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Traffic marshalling during morning peak"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Description</label>
                <textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Details, safety briefing, tools required..."
                  rows={3}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribution Modal */}
      {showContribModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="font-bold text-navy text-base">Pledge Resource / Material</h3>
            <form onSubmit={handleAddContribution} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Resource Type</label>
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as ResourceType)}
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol bg-white focus:outline-none focus:ring-2 focus:ring-teal/30"
                >
                  <option value="VOLUNTEER_TIME">Volunteer Time / Labour</option>
                  <option value="EQUIPMENT">Equipment & Tools</option>
                  <option value="MATERIALS">Materials (Cement, Gravel, Asphalt)</option>
                  <option value="EXPERTISE">Professional / Engineering Expertise</option>
                  <option value="VENUE">Venue / Storage Facilities</option>
                  <option value="FINANCIAL_PLEDGE">Financial Support Pledge</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  placeholder="e.g. 5 bags of rapid hardening bitumen"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-navy mb-1">Quantity or Hours</label>
                <input
                  type="text"
                  value={resQty}
                  onChange={(e) => setResQty(e.target.value)}
                  placeholder="e.g. 10 hours, 5 bags, 2 drills"
                  className="w-full p-2.5 text-xs rounded-xl border border-bordercol focus:outline-none focus:ring-2 focus:ring-teal/30"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowContribModal(false)}
                  className="px-4 py-2 rounded-lg border border-bordercol text-xs font-semibold text-muted hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest-light"
                >
                  Record Pledge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

