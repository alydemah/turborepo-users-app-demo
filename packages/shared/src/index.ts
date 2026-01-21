import { z } from "zod";

// ============================================
// Zod Schemas
// ============================================

export const UserRole = z.enum(["admin", "editor", "viewer"]);
export type UserRoleType = z.infer<typeof UserRole>;


// Name validation regex - letters, spaces, hyphens, apostrophes only
// TODO can be enhanced later for different use cases
const nameRegex = /^[a-zA-Z\s'-]+$/;

// Base user schema (for existing users with ID)
export const userModel = z.object({
  id: z.number(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email format"),
  phoneNumber: z.string().optional(),
  birthDate: z.string().optional(),
  role: UserRole,
});

// Schema for creating new users (without ID, with conditional validation)
export const createUserSchema = z
  .object({
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email format"),
    phoneNumber: z.string().optional(),
    birthDate: z.string().optional(),
    role: UserRole,
  })
  .superRefine((data, ctx) => {
    // Validate firstName - no numbers allowed
    if (data.firstName && !nameRegex.test(data.firstName)) {
      ctx.issues.push({
        code: "custom",
        input: data.firstName,
        message: "First name can only contain letters, spaces, hyphens, and apostrophes",
        path: ["firstName"],
      });
    }

    // Validate lastName - no numbers allowed
    if (data.lastName && !nameRegex.test(data.lastName)) {
      ctx.issues.push({
        code: "custom",
        input: data.lastName,
        message: "Last name can only contain letters, spaces, hyphens, and apostrophes",
        path: ["lastName"],
      });
    }

    // Conditional validation based on role
    if (data.role === "admin") {
      // Admin requires both phone AND birthDate
      if (!data.phoneNumber || data.phoneNumber.trim() === "") {
        ctx.issues.push({
          code: "custom",
          input: data.phoneNumber,
          message: "Phone number is required for admin role",
          path: ["phoneNumber"],
        });
      }
      
      if (!data.birthDate || data.birthDate.trim() === "") {
        ctx.issues.push({
          code: "custom",
          input: data.birthDate,
          message: "Birth date is required for admin role",
          path: ["birthDate"],
        });
      } else if (isNaN(Date.parse(data.birthDate))) {
        ctx.issues.push({
          code: "custom",
          input: data.birthDate,
          message: "Invalid date format",
          path: ["birthDate"],
        });
      }
    } else if (data.role === "editor") {
      // Editor requires phone
      if (!data.phoneNumber || data.phoneNumber.trim() === "") {
        ctx.issues.push({
          code: "custom",
          input: data.phoneNumber,
          message: "Phone number is required for editor role",
          path: ["phoneNumber"],
        });
      }
    }
    // Viewer has no additional required fields

    // Validate birthDate format if provided
    if (data.birthDate && data.birthDate.trim() !== "" && isNaN(Date.parse(data.birthDate))) {
      ctx.issues.push({
        code: "custom",
        input: data.birthDate,
        message: "Invalid date format",
        path: ["birthDate"],
      });
    }
  });


export type UserDto = z.infer<typeof userModel>;
export type CreateUserDto = z.infer<typeof createUserSchema>;

// ============================================
// Pagination
// ============================================

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}



export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 25;

export const API_VERSION = "1.0.0";

