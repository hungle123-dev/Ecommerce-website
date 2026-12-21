import { z } from 'zod';

const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s.-]/g, ''))
  .pipe(z.string().regex(/^(0|\+84)\d{9,10}$/, 'Số điện thoại không hợp lệ'));

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(100).optional(),
  phone: phone.nullable().optional(),
});

export const profileSchema = z
  .object({
    id: z.uuid(),
    email: z.string(),
    emailVerified: z.boolean(),
    fullName: z.string(),
    phone: z.string().nullable(),
  })
  .meta({ id: 'Profile' });

const addressFields = {
  fullName: z.string().trim().min(1).max(100),
  phone,
  province: z.string().trim().min(1).max(100),
  ward: z.string().trim().min(1).max(100),
  streetLine: z.string().trim().min(1).max(200),
};

export const createAddressSchema = z.object({
  ...addressFields,
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = z.object({
  fullName: addressFields.fullName.optional(),
  phone: addressFields.phone.optional(),
  province: addressFields.province.optional(),
  ward: addressFields.ward.optional(),
  streetLine: addressFields.streetLine.optional(),
  isDefault: z.literal(true).optional(),
});

export const addressSchema = z
  .object({
    id: z.uuid(),
    ...addressFields,
    isDefault: z.boolean(),
  })
  .meta({ id: 'Address' });

export const addressListSchema = z.object({ items: z.array(addressSchema) });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;
export type AddressView = z.infer<typeof addressSchema>;
export type AddressList = z.infer<typeof addressListSchema>;
