export type Role = 'Admin' | 'Project Manager' | 'Team Member';
export type ProjectStatus = 'Active' | 'On Hold' | 'Completed' | 'Archived';
export type TaskStatus = 'To Do' | 'In Progress' | 'Review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
}

export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: Role;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  ownerId: string;
  startDate: string;
  endDate: string;
  status: ProjectStatus;
}

export interface ProjectMember {
  projectId: string;
  userId: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assigneeIds: string[];
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  labels: string[];
  attachments: Attachment[];
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  body: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface Activity {
  id: string;
  workspaceId: string;
  projectId?: string;
  actorId: string;
  action: string;
  entityId: string;
  entityType: string;
  entityTitle: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  userId: string;
  message: string;
  read: boolean;
  link: string;
  createdAt: string;
}

export interface AppState {
  currentUser: User | null;
  currentWorkspace: Workspace | null;
  users: User[];
  workspaces: Workspace[];
  workspaceMembers: WorkspaceMember[];
  projects: Project[];
  projectMembers: ProjectMember[];
  tasks: Task[];
  comments: Comment[];
  milestones: Milestone[];
  activities: Activity[];
  notifications: Notification[];
}
