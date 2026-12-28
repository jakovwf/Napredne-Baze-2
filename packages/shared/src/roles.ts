export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const POST_STATUSES = ['draft', 'scheduled', 'published', 'removed'] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
