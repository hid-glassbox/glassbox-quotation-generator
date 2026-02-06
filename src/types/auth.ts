// User roles
export type UserRole = "admin" | "sales";

// User interface
export interface User {
  id: string;
  email: string;
  name: string;
  password: string; // hashed
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

// User without password (for client-side)
export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

// Session user (extends NextAuth)
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}
