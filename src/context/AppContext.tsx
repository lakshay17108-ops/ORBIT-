import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  ApiError,
  clearToken,
  getServerState,
  loginRequest,
  registerRequest,
  saveServerState,
} from '../api';
import {
  AppState,
  User,
  Workspace,
  Project,
  Task,
  Comment,
  Milestone,
  Activity,
  Notification,
  Role,
  ProjectStatus,
  TaskStatus,
  TaskPriority,
} from '../types';
import { SEED_DATA } from './seedData';

// ─── Context shape ───────────────────────────────────────────────────────────

interface AppContextValue {
  state: AppState;
  ready: boolean;
  persistenceError: string | null;

  // Auth
  login(email: string, password: string): Promise<boolean>;
  logout(): void;
  register(name: string, email: string, password: string): Promise<boolean>;

  // Workspace
  createWorkspace(name: string): Workspace;
  joinWorkspace(inviteCode: string): boolean;
  updateWorkspace(data: Partial<Workspace>): void;
  regenerateInviteCode(): string;

  // Projects
  createProject(data: Omit<Project, 'id' | 'workspaceId' | 'ownerId'>): Project;
  updateProject(id: string, data: Partial<Project>): void;

  // Tasks
  createTask(data: Omit<Task, 'id'>): Task;
  updateTask(id: string, data: Partial<Task>): void;
  deleteTask(id: string): void;

  // Comments
  addComment(taskId: string, body: string): Comment;

  // Milestones
  createMilestone(data: Omit<Milestone, 'id'>): Milestone;
  updateMilestone(id: string, data: Partial<Milestone>): void;
  deleteMilestone(id: string): void;

  // Members
  inviteMember(email: string, role: Role): boolean;
  updateMemberRole(userId: string, role: Role): void;
  removeMember(userId: string): void;

  // Notifications
  markNotificationRead(id: string): void;
  markAllNotificationsRead(): void;

  // Activities & Notifications (internal helpers exposed for components)
  addActivity(activity: Omit<Activity, 'id' | 'timestamp'>): void;
  addNotification(notification: Omit<Notification, 'id' | 'createdAt'>): void;

  // Demo helpers
  resetDemoData(): void;
  switchRole(role: Role): void;
  getCurrentUserRole(): Role | null;

  // User / profile
  updateUser(data: Partial<User>): void;
}

// ─── Context creation ────────────────────────────────────────────────────────

const AppContext = createContext<AppContextValue | null>(null);

function createSessionState(data: AppState | null, user: User): AppState {
  const base = data ?? SEED_DATA;
  const sessionUser = {
    ...user,
    ...base.users.find((item) => item.id === user.id),
    id: user.id,
    email: user.email,
  };
  const users = [...base.users.filter((item) => item.id !== user.id), sessionUser];
  const membership = base.workspaceMembers.find((item) => item.userId === user.id);
  const workspace = membership
    ? base.workspaces.find((item) => item.id === membership.workspaceId) ?? null
    : null;

  return { ...base, users, currentUser: sessionUser, currentWorkspace: workspace };
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(SEED_DATA);
  const [ready, setReady] = useState(false);
  const [persistenceError, setPersistenceError] = useState<string | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('projectflow_token');

    if (!token) {
      setReady(true);
      return () => { active = false; };
    }

    getServerState()
      .then(({ state: storedState, user }) => {
        if (active) setState(createSessionState(storedState, user));
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) clearToken();
        if (active) {
          setPersistenceError(error instanceof Error ? error.message : 'Unable to load saved data.');
          console.error('Unable to restore the ProjectFlow session.', error);
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!ready || !state.currentUser || !localStorage.getItem('projectflow_token')) return;

    const snapshot = { ...state, currentUser: null, currentWorkspace: null };
    saveQueue.current = saveQueue.current
      .catch(() => undefined)
      .then(() => {
        if (localStorage.getItem('projectflow_token')) return saveServerState(snapshot);
      })
      .then(() => setPersistenceError(null))
      .catch((error: unknown) => {
        setPersistenceError(error instanceof Error ? error.message : 'Unable to save app data.');
        console.error('Unable to save ProjectFlow data.', error);
      });
  }, [ready, state]);

  // Convenience updater
  const patch = useCallback((updater: (prev: AppState) => AppState) => {
    setState(updater);
  }, []);

  // ── Auth ──────────────────────────────────────────────────────────────────

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    try {
      await loginRequest(email, password);
      const { state: storedState, user } = await getServerState();
      setState(createSessionState(storedState, user));
      setPersistenceError(null);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return false;
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    clearToken();
    patch((prev) => ({ ...prev, currentUser: null, currentWorkspace: null }));
  }, [patch]);

  const register = useCallback(async (
    name: string,
    email: string,
    password: string
  ): Promise<boolean> => {
    try {
      await registerRequest(name, email, password);
      const { state: storedState, user } = await getServerState();
      setState(createSessionState(storedState, user));
      setPersistenceError(null);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) return false;
      throw error;
    }
  }, []);

  // ── Workspace ─────────────────────────────────────────────────────────────

  const createWorkspace = useCallback(
    (name: string): Workspace => {
      if (!state.currentUser) throw new Error('Not authenticated');
      const ws: Workspace = {
        id: uuidv4(),
        name,
        ownerId: state.currentUser.id,
        inviteCode: Math.random().toString(36).substring(2, 10).toUpperCase(),
      };
      const member = {
        workspaceId: ws.id,
        userId: state.currentUser.id,
        role: 'Admin' as Role,
      };
      patch((prev) => ({
        ...prev,
        workspaces: [...prev.workspaces, ws],
        workspaceMembers: [...prev.workspaceMembers, member],
        currentWorkspace: ws,
      }));
      return ws;
    },
    [state.currentUser, patch]
  );

  const joinWorkspace = useCallback(
    (inviteCode: string): boolean => {
      if (!state.currentUser) return false;
      const ws = state.workspaces.find((w) => w.inviteCode === inviteCode);
      if (!ws) return false;

      const alreadyMember = state.workspaceMembers.some(
        (m) => m.workspaceId === ws.id && m.userId === state.currentUser!.id
      );
      if (alreadyMember) {
        patch((prev) => ({ ...prev, currentWorkspace: ws }));
        return true;
      }

      const member = {
        workspaceId: ws.id,
        userId: state.currentUser.id,
        role: 'Team Member' as Role,
      };
      patch((prev) => ({
        ...prev,
        workspaceMembers: [...prev.workspaceMembers, member],
        currentWorkspace: ws,
      }));
      return true;
    },
    [state.currentUser, state.workspaces, state.workspaceMembers, patch]
  );

  const updateWorkspace = useCallback(
    (data: Partial<Workspace>): void => {
      patch((prev) => ({
        ...prev,
        workspaces: prev.workspaces.map((w) =>
          w.id === prev.currentWorkspace?.id ? { ...w, ...data } : w
        ),
        currentWorkspace:
          prev.currentWorkspace
            ? { ...prev.currentWorkspace, ...data }
            : prev.currentWorkspace,
      }));
    },
    [patch]
  );

  const regenerateInviteCode = useCallback((): string => {
    const code = Math.random().toString(36).substring(2, 10).toUpperCase();
    updateWorkspace({ inviteCode: code });
    return code;
  }, [updateWorkspace]);

  // ── Projects ──────────────────────────────────────────────────────────────

  const createProject = useCallback(
    (data: Omit<Project, 'id' | 'workspaceId' | 'ownerId'>): Project => {
      if (!state.currentUser || !state.currentWorkspace)
        throw new Error('Not authenticated');
      const project: Project = {
        id: uuidv4(),
        workspaceId: state.currentWorkspace.id,
        ownerId: state.currentUser.id,
        ...data,
      };
      const member = { projectId: project.id, userId: state.currentUser.id };
      patch((prev) => ({
        ...prev,
        projects: [...prev.projects, project],
        projectMembers: [...prev.projectMembers, member],
      }));
      return project;
    },
    [state.currentUser, state.currentWorkspace, patch]
  );

  const updateProject = useCallback(
    (id: string, data: Partial<Project>): void => {
      patch((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...data } : p)),
      }));
    },
    [patch]
  );

  // ── Tasks ─────────────────────────────────────────────────────────────────

  const createTask = useCallback(
    (data: Omit<Task, 'id'>): Task => {
      const task: Task = { id: uuidv4(), ...data };
      patch((prev) => ({ ...prev, tasks: [...prev.tasks, task] }));
      return task;
    },
    [patch]
  );

  const updateTask = useCallback(
    (id: string, data: Partial<Task>): void => {
      patch((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...data } : t)),
      }));
    },
    [patch]
  );

  const deleteTask = useCallback(
    (id: string): void => {
      patch((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        comments: prev.comments.filter((c) => c.taskId !== id),
      }));
    },
    [patch]
  );

  // ── Comments ──────────────────────────────────────────────────────────────

  const addComment = useCallback(
    (taskId: string, body: string): Comment => {
      if (!state.currentUser) throw new Error('Not authenticated');
      const comment: Comment = {
        id: uuidv4(),
        taskId,
        userId: state.currentUser.id,
        body,
        createdAt: new Date().toISOString(),
      };
      patch((prev) => ({ ...prev, comments: [...prev.comments, comment] }));
      return comment;
    },
    [state.currentUser, patch]
  );

  // ── Milestones ────────────────────────────────────────────────────────────

  const createMilestone = useCallback(
    (data: Omit<Milestone, 'id'>): Milestone => {
      const milestone: Milestone = { id: uuidv4(), ...data };
      patch((prev) => ({ ...prev, milestones: [...prev.milestones, milestone] }));
      return milestone;
    },
    [patch]
  );

  const updateMilestone = useCallback(
    (id: string, data: Partial<Milestone>): void => {
      patch((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id ? { ...m, ...data } : m
        ),
      }));
    },
    [patch]
  );

  const deleteMilestone = useCallback(
    (id: string): void => {
      patch((prev) => ({
        ...prev,
        milestones: prev.milestones.filter((m) => m.id !== id),
      }));
    },
    [patch]
  );

  // ── Members ───────────────────────────────────────────────────────────────

  const inviteMember = useCallback(
    (email: string, role: Role): boolean => {
      if (!state.currentWorkspace) return false;
      const user = state.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      );
      if (!user) return false;

      const alreadyMember = state.workspaceMembers.some(
        (m) => m.workspaceId === state.currentWorkspace!.id && m.userId === user.id
      );
      if (alreadyMember) return false;

      const member = {
        workspaceId: state.currentWorkspace.id,
        userId: user.id,
        role,
      };
      patch((prev) => ({
        ...prev,
        workspaceMembers: [...prev.workspaceMembers, member],
      }));
      return true;
    },
    [state.currentWorkspace, state.users, state.workspaceMembers, patch]
  );

  const updateMemberRole = useCallback(
    (userId: string, role: Role): void => {
      if (!state.currentWorkspace) return;
      const wsId = state.currentWorkspace.id;
      patch((prev) => ({
        ...prev,
        workspaceMembers: prev.workspaceMembers.map((m) =>
          m.workspaceId === wsId && m.userId === userId ? { ...m, role } : m
        ),
      }));
    },
    [state.currentWorkspace, patch]
  );

  const removeMember = useCallback(
    (userId: string): void => {
      if (!state.currentWorkspace) return;
      const wsId = state.currentWorkspace.id;
      patch((prev) => ({
        ...prev,
        workspaceMembers: prev.workspaceMembers.filter(
          (m) => !(m.workspaceId === wsId && m.userId === userId)
        ),
      }));
    },
    [state.currentWorkspace, patch]
  );

  // ── Notifications ─────────────────────────────────────────────────────────

  const markNotificationRead = useCallback(
    (id: string): void => {
      patch((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      }));
    },
    [patch]
  );

  const markAllNotificationsRead = useCallback((): void => {
    if (!state.currentUser) return;
    const userId = state.currentUser.id;
    patch((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === userId ? { ...n, read: true } : n
      ),
    }));
  }, [state.currentUser, patch]);

  // ── Activities & Notifications ────────────────────────────────────────────

  const addActivity = useCallback(
    (activity: Omit<Activity, 'id' | 'timestamp'>): void => {
      const full: Activity = {
        id: uuidv4(),
        timestamp: new Date().toISOString(),
        ...activity,
      };
      patch((prev) => ({ ...prev, activities: [full, ...prev.activities] }));
    },
    [patch]
  );

  const addNotification = useCallback(
    (notification: Omit<Notification, 'id' | 'createdAt'>): void => {
      const full: Notification = {
        id: uuidv4(),
        createdAt: new Date().toISOString(),
        ...notification,
      };
      patch((prev) => ({ ...prev, notifications: [full, ...prev.notifications] }));
    },
    [patch]
  );

  // ── Demo helpers ──────────────────────────────────────────────────────────

  const resetDemoData = useCallback((): void => {
    setState(SEED_DATA);
  }, []);

  const switchRole = useCallback(
    (role: Role): void => {
      if (!state.currentUser || !state.currentWorkspace) return;
      updateMemberRole(state.currentUser.id, role);
    },
    [state.currentUser, state.currentWorkspace, updateMemberRole]
  );

  const getCurrentUserRole = useCallback((): Role | null => {
    if (!state.currentUser || !state.currentWorkspace) return null;
    const membership = state.workspaceMembers.find(
      (m) =>
        m.userId === state.currentUser!.id &&
        m.workspaceId === state.currentWorkspace!.id
    );
    return membership?.role ?? null;
  }, [state.currentUser, state.currentWorkspace, state.workspaceMembers]);

  // ── User profile ──────────────────────────────────────────────────────────

  const updateUser = useCallback(
    (data: Partial<User>): void => {
      if (!state.currentUser) return;
      const id = state.currentUser.id;
      patch((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === id ? { ...u, ...data } : u)),
        currentUser: prev.currentUser ? { ...prev.currentUser, ...data } : prev.currentUser,
      }));
    },
    [state.currentUser, patch]
  );

  // ── Context value ─────────────────────────────────────────────────────────

  const value: AppContextValue = {
    state,
    ready,
    persistenceError,
    login,
    logout,
    register,
    createWorkspace,
    joinWorkspace,
    updateWorkspace,
    regenerateInviteCode,
    createProject,
    updateProject,
    createTask,
    updateTask,
    deleteTask,
    addComment,
    createMilestone,
    updateMilestone,
    deleteMilestone,
    inviteMember,
    updateMemberRole,
    removeMember,
    markNotificationRead,
    markAllNotificationsRead,
    addActivity,
    addNotification,
    resetDemoData,
    switchRole,
    getCurrentUserRole,
    updateUser,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
}

export default AppContext;
