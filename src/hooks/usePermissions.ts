import { useApp } from '../context/AppContext';

// Hook that returns permission booleans based on current user's role
export function usePermissions() {
  const { getCurrentUserRole, state } = useApp();
  const role = getCurrentUserRole();
  const isAdmin = role === 'Admin';
  const isPM = role === 'Project Manager';
  const isMember = role === 'Team Member';

  return {
    role,
    canInviteMembers: isAdmin,
    canRemoveMembers: isAdmin,
    canChangeRoles: isAdmin,
    canCreateProject: isAdmin || isPM,
    canEditAnyProject: isAdmin,
    canEditOwnProject: isAdmin || isPM,
    canArchiveProject: isAdmin || isPM,
    canDeleteProject: isAdmin,
    canCreateTask: true,
    canEditAnyTask: isAdmin || isPM,
    canDeleteAnyTask: isAdmin || isPM,
    canManageMilestones: isAdmin || isPM,
    canPostComments: true,
    canViewWorkspaceSettings: isAdmin,
    canManageWorkspace: isAdmin,
    isAdmin,
    isPM,
    isMember,
  };
}
