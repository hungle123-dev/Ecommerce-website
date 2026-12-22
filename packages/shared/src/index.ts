export const NAME_MIN_LENGTH = 2
export const NAME_MAX_LENGTH = 80
export const EMAIL_MAX_LENGTH = 254
export const USER_ROLES = ['ADMIN', 'EDITOR', 'MEMBER'] as const
export type UserRole = (typeof USER_ROLES)[number]
