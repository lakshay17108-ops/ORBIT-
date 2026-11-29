import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus, FolderKanban, Calendar, Users, CheckSquare, X, Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePermissions } from '../hooks/usePermissions';
import { Project, ProjectStatus, Task, User, ProjectMember } from '../types/index';

// ─── Status badge ────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<ProjectStatus, string> = {
  Active: 'bg-green-100 text-green-700',
  'On Hold': 'bg-yellow-100 text-yellow-700',
  Completed: 'bg-blue-100 text-blue-700',
  Archived: 'bg-slate-100 text-slate-500',
};

function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}

// ─── Avatar helpers ───────────────────────────────────────────────────────────
function Avatar({ user, size = 7 }: { user: User; size?: number }) {
  const initials = user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 'bg-pink-500'];
  const color = colors[user.id.charCodeAt(user.id.length - 1) % colors.length];
  return (
    <div
      className={`w-${size} h-${size} rounded-full ${color} flex items-center justify-center text-white font-semibold text-xs ring-2 ring-white`}
      title={user.name}
    >
      {user.avatar ? (
        <img src={user.avatar} alt={user.name} className="w-full h-full rounded-full object-cover" />
      ) : initials}
    </div>
  );
}

// ─── Progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full bg-slate-200 rounded-full h-1.5">
      <div
        className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

// ─── Format date ─────────────────────────────────────────────────────────────
function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ─── Project Card ─────────────────────────────────────────────────────────────
interface ProjectCardProps {
  project: Project;
  tasks: Task[];
  members: User[];
}

function ProjectCard({ project, tasks, members }: ProjectCardProps) {
  const navigate = useNavigate();
  const doneTasks = tasks.filter(t => t.status === 'Done').length;
  const totalTasks = tasks.length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const visibleMembers = members.slice(0, 4);
  const overflow = members.length - 4;

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      className="bg-white rounded-xl border border-slate-200 p-5 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all duration-200 flex flex-col gap-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-800 leading-tight line-clamp-1">{project.name}</h3>
        <StatusBadge status={project.status} />
      </div>

      {/* Description */}
      <p className="text-sm text-slate-500 line-clamp-2 leading-relaxed">
        {project.description || 'No description provided.'}
      </p>

      {/* Members */}
      <div className="flex items-center gap-1.5">
        <div className="flex -space-x-2">
          {visibleMembers.map(m => <Avatar key={m.id} user={m} size={7} />)}
          {overflow > 0 && (
            <div className="w-7 h-7 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-xs text-slate-600 font-medium">
              +{overflow}
            </div>
          )}
        </div>
        {members.length === 0 && (
          <span className="text-xs text-slate-400 flex items-center gap-1"><Users className="w-3 h-3" />No members</span>
        )}
      </div>

      {/* Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" />{doneTasks}/{totalTasks} tasks done</span>
          <span className="font-medium text-slate-700">{progress}%</span>
        </div>
        <ProgressBar value={progress} />
      </div>

      {/* Dates */}
      {(project.startDate || project.endDate) && (
        <div className="flex items-center gap-1 text-xs text-slate-400">
          <Calendar className="w-3 h-3 shrink-0" />
          <span>{formatDate(project.startDate)} – {formatDate(project.endDate)}</span>
        </div>
      )}
    </div>
  );
}

// ─── New Project Modal ────────────────────────────────────────────────────────
interface NewProjectModalProps {
  onClose: () => void;
  onCreate: (data: { name: string; description: string; startDate: string; endDate: string }) => void;
}

function NewProjectModal({ onClose, onCreate }: NewProjectModalProps) {
  const [form, setForm] = useState({ name: '', description: '', startDate: '', endDate: '' });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Project name is required';
    if (form.startDate && form.endDate && form.endDate < form.startDate)
      e.endDate = 'End date must be after start date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onCreate(form);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">New Project</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Project Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Website Redesign"
              className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${errors.name ? 'border-red-400' : 'border-slate-200'}`}
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3}
              placeholder="What is this project about?"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                className={`w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${errors.endDate ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.endDate && <p className="text-xs text-red-500 mt-1">{errors.endDate}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
const FILTER_TABS: Array<'All' | ProjectStatus> = ['All', 'Active', 'On Hold', 'Completed', 'Archived'];

export default function ProjectsPage() {
  const { state, createProject, addActivity } = useApp();
  const { canCreateProject } = usePermissions();
  const navigate = useNavigate();

  const [activeFilter, setActiveFilter] = useState<'All' | ProjectStatus>('All');
  const [showModal, setShowModal] = useState(false);

  const workspaceProjects = useMemo(
    () => state.projects.filter(p => p.workspaceId === state.currentWorkspace?.id),
    [state.projects, state.currentWorkspace]
  );

  const filteredProjects = useMemo(() => {
    if (activeFilter === 'All') return workspaceProjects;
    return workspaceProjects.filter(p => p.status === activeFilter);
  }, [workspaceProjects, activeFilter]);

  const getProjectMembers = (projectId: string): User[] => {
    const memberIds = state.projectMembers
      .filter(pm => pm.projectId === projectId)
      .map(pm => pm.userId);
    return state.users.filter(u => memberIds.includes(u.id));
  };

  const getProjectTasks = (projectId: string): Task[] =>
    state.tasks.filter(t => t.projectId === projectId);

  const handleCreate = async (data: { name: string; description: string; startDate: string; endDate: string }) => {
    if (!state.currentWorkspace || !state.currentUser) return;
    const newProject = await createProject({
      name: data.name,
      description: data.description,
      startDate: data.startDate,
      endDate: data.endDate,
      workspaceId: state.currentWorkspace.id,
      ownerId: state.currentUser.id,
      status: 'Active',
    });
    addActivity({
      workspaceId: state.currentWorkspace.id,
      actorId: state.currentUser.id,
      action: 'created project',
      entityId: newProject.id,
      entityType: 'project',
      entityTitle: data.name,
    });
    navigate(`/projects/${newProject.id}`);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-xl">
              <FolderKanban className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Projects</h1>
              <p className="text-sm text-slate-500">{workspaceProjects.length} project{workspaceProjects.length !== 1 ? 's' : ''} in {state.currentWorkspace?.name}</p>
            </div>
          </div>
          {canCreateProject && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" /> New Project
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl mb-6 w-fit">
          {FILTER_TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveFilter(tab)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                activeFilter === tab
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
              {tab !== 'All' && (
                <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                  activeFilter === tab ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  {workspaceProjects.filter(p => p.status === tab).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Grid */}
        {filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="p-4 bg-slate-100 rounded-2xl mb-4">
              <FolderKanban className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 mb-1">No projects found</h3>
            <p className="text-sm text-slate-400 mb-4">
              {activeFilter === 'All' ? 'Create your first project to get started.' : `No ${activeFilter} projects.`}
            </p>
            {canCreateProject && activeFilter === 'All' && (
              <button
                onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" /> New Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map(project => (
              <ProjectCard
                key={project.id}
                project={project}
                tasks={getProjectTasks(project.id)}
                members={getProjectMembers(project.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <NewProjectModal onClose={() => setShowModal(false)} onCreate={handleCreate} />
      )}
    </div>
  );
}
