export const ROLES = {
  ADMIN: "admin",
  STAFF: "staff",
  STUDENT: "student",
};

// Role permissions (define what each role can do)
export const ROLE_PERMISSIONS = {
  admin: [
    "view_all_events",
    "approve_events",
    "reject_events",
    "manage_users",
    "view_analytics",
  ],
  staff: [
    "submit_event",
    "view_own_events",
    "edit_own_events",
    "view_approvals",
    "manage_event_logistics",
  ],
  student: [
    "submit_event",
    "view_own_events",
    "edit_own_events",
    "view_approvals",
  ],
};

// Check if user has permission
export const hasPermission = (role, permission) => {
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
};
