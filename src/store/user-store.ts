import { create } from "zustand";
import { persist } from "zustand/middleware";
import bcrypt from "bcryptjs";
import type { User, UserRole, SafeUser } from "@/types/auth";

interface UserState {
  users: User[];

  // Actions
  addUser: (email: string, name: string, password: string, role: UserRole) => User | null;
  updateUser: (id: string, updates: Partial<Pick<User, "name" | "email" | "role">>) => void;
  updatePassword: (id: string, newPassword: string) => void;
  deleteUser: (id: string) => void;
  getUserByEmail: (email: string) => User | undefined;
  getUserById: (id: string) => User | undefined;
  validatePassword: (email: string, password: string) => User | null;
  getUsers: () => SafeUser[];
}

// Generate unique ID
function generateId(): string {
  return `user-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Hash password
function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

// Default users (created on first load)
const defaultUsers: User[] = [
  {
    id: "user-admin-default",
    email: "admin@glassbox.id",
    name: "Admin",
    password: hashPassword("admin123"),
    role: "admin",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-sales-default",
    email: "sales@glassbox.id",
    name: "Sales Team",
    password: hashPassword("sales123"),
    role: "sales",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      users: defaultUsers,

      addUser: (email, name, password, role) => {
        const existing = get().users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase()
        );
        if (existing) return null;

        const newUser: User = {
          id: generateId(),
          email: email.toLowerCase(),
          name,
          password: hashPassword(password),
          role,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          users: [...state.users, newUser],
        }));

        return newUser;
      },

      updateUser: (id, updates) => {
        set((state) => ({
          users: state.users.map((user) =>
            user.id === id
              ? {
                  ...user,
                  ...updates,
                  email: updates.email?.toLowerCase() || user.email,
                  updatedAt: new Date().toISOString(),
                }
              : user
          ),
        }));
      },

      updatePassword: (id, newPassword) => {
        set((state) => ({
          users: state.users.map((user) =>
            user.id === id
              ? {
                  ...user,
                  password: hashPassword(newPassword),
                  updatedAt: new Date().toISOString(),
                }
              : user
          ),
        }));
      },

      deleteUser: (id) => {
        set((state) => ({
          users: state.users.filter((user) => user.id !== id),
        }));
      },

      getUserByEmail: (email) => {
        return get().users.find(
          (u) => u.email.toLowerCase() === email.toLowerCase()
        );
      },

      getUserById: (id) => {
        return get().users.find((u) => u.id === id);
      },

      validatePassword: (email, password) => {
        const user = get().getUserByEmail(email);
        if (!user) return null;

        const isValid = bcrypt.compareSync(password, user.password);
        return isValid ? user : null;
      },

      getUsers: () => {
        return get().users.map(({ password, ...user }) => user);
      },
    }),
    {
      name: "gb-user-storage",
    }
  )
);
