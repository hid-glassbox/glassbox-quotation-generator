"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter } from "next/navigation";
import bcrypt from "bcryptjs";
import type { SafeUser, UserRole, User } from "@/types/auth";

interface AuthContextType {
  user: SafeUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAdmin: boolean;
  isSales: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Default users for initial setup
function getDefaultUsers(): User[] {
  return [
    {
      id: "user-admin-default",
      email: "admin@glassbox.id",
      name: "Admin",
      password: bcrypt.hashSync("admin123", 10),
      role: "admin",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "user-sales-default",
      email: "sales@glassbox.id",
      name: "Sales Team",
      password: bcrypt.hashSync("sales123", 10),
      role: "sales",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

// Initialize user store if it doesn't exist
function ensureUserStoreExists(): void {
  const userStoreData = localStorage.getItem("gb-user-storage");
  if (!userStoreData) {
    const initialState = {
      state: {
        users: getDefaultUsers(),
      },
      version: 0,
    };
    localStorage.setItem("gb-user-storage", JSON.stringify(initialState));
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Load session from localStorage on mount
  useEffect(() => {
    // Ensure user store exists before loading session
    ensureUserStoreExists();

    const stored = localStorage.getItem("gb-auth-session");
    if (stored) {
      try {
        const session = JSON.parse(stored);
        setUser(session);
      } catch {
        localStorage.removeItem("gb-auth-session");
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // Ensure user store exists
    ensureUserStoreExists();

    // Get user store from localStorage
    const userStoreData = localStorage.getItem("gb-user-storage");
    if (!userStoreData) {
      return { success: false, error: "Unable to access user data. Please refresh the page." };
    }

    try {
      const { state } = JSON.parse(userStoreData);
      const users = state.users || [];

      const foundUser = users.find(
        (u: { email: string }) => u.email.toLowerCase() === email.toLowerCase()
      );

      if (!foundUser) {
        return { success: false, error: "Invalid email or password" };
      }

      const isValid = bcrypt.compareSync(password, foundUser.password);

      if (!isValid) {
        return { success: false, error: "Invalid email or password" };
      }

      // Create safe user (without password)
      const safeUser: SafeUser = {
        id: foundUser.id,
        email: foundUser.email,
        name: foundUser.name,
        role: foundUser.role,
      };

      // Store session
      localStorage.setItem("gb-auth-session", JSON.stringify(safeUser));
      setUser(safeUser);

      return { success: true };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: "An error occurred during login" };
    }
  };

  const logout = () => {
    localStorage.removeItem("gb-auth-session");
    setUser(null);
    router.push("/login");
  };

  const isAdmin = user?.role === "admin";
  const isSales = user?.role === "sales";

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        isAdmin,
        isSales,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// HOC for protected routes
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles?: UserRole[]
) {
  return function ProtectedComponent(props: P) {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !user) {
        router.push("/login");
      } else if (!isLoading && user && allowedRoles && !allowedRoles.includes(user.role)) {
        router.push("/");
      }
    }, [user, isLoading, router]);

    if (isLoading) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
            <p className="mt-2 text-muted-foreground">Loading...</p>
          </div>
        </div>
      );
    }

    if (!user) {
      return null;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return null;
    }

    return <Component {...props} />;
  };
}
