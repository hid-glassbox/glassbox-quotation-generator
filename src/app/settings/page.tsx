"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/contexts/auth-context";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  User,
  Users,
  Shield,
  Key,
  Check,
  AlertCircle,
} from "lucide-react";
import type { UserRole, SafeUser } from "@/types/auth";

export default function SettingsPage() {
  const { user, isLoading, isAdmin, logout } = useAuth();
  const {
    getUsers,
    addUser,
    updateUser,
    updatePassword,
    deleteUser,
  } = useUserStore();
  const router = useRouter();

  const [users, setUsers] = useState<SafeUser[]>([]);
  const [newUserDialog, setNewUserDialog] = useState(false);
  const [editUserDialog, setEditUserDialog] = useState<string | null>(null);
  const [changePasswordDialog, setChangePasswordDialog] = useState(false);

  // Form states
  const [newUserForm, setNewUserForm] = useState({
    email: "",
    name: "",
    password: "",
    role: "sales" as UserRole,
  });
  const [editUserForm, setEditUserForm] = useState({
    email: "",
    name: "",
    role: "sales" as UserRole,
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Load users
  useEffect(() => {
    setUsers(getUsers());
  }, [getUsers]);

  const refreshUsers = () => {
    setUsers(getUsers());
  };

  const handleAddUser = () => {
    if (!newUserForm.email || !newUserForm.name || !newUserForm.password) {
      setMessage({ type: "error", text: "Please fill all fields" });
      return;
    }

    const result = addUser(
      newUserForm.email,
      newUserForm.name,
      newUserForm.password,
      newUserForm.role
    );

    if (result) {
      setMessage({ type: "success", text: "User created successfully" });
      setNewUserForm({ email: "", name: "", password: "", role: "sales" });
      setNewUserDialog(false);
      refreshUsers();
    } else {
      setMessage({ type: "error", text: "Email already exists" });
    }

    setTimeout(() => setMessage(null), 3000);
  };

  const handleUpdateUser = (userId: string) => {
    updateUser(userId, {
      email: editUserForm.email,
      name: editUserForm.name,
      role: editUserForm.role,
    });
    setMessage({ type: "success", text: "User updated successfully" });
    setEditUserDialog(null);
    refreshUsers();
    setTimeout(() => setMessage(null), 3000);
  };

  const handleDeleteUser = (userId: string) => {
    if (userId === user?.id) {
      setMessage({ type: "error", text: "You cannot delete your own account" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    if (confirm("Are you sure you want to delete this user?")) {
      deleteUser(userId);
      setMessage({ type: "success", text: "User deleted successfully" });
      refreshUsers();
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setMessage({ type: "error", text: "Passwords do not match" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters" });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    // Validate current password
    const bcrypt = await import("bcryptjs");
    const userStoreData = localStorage.getItem("gb-user-storage");
    if (userStoreData && user) {
      const { state } = JSON.parse(userStoreData);
      const currentUser = state.users.find((u: { id: string }) => u.id === user.id);
      if (currentUser && !bcrypt.compareSync(passwordForm.currentPassword, currentUser.password)) {
        setMessage({ type: "error", text: "Current password is incorrect" });
        setTimeout(() => setMessage(null), 3000);
        return;
      }
    }

    updatePassword(user!.id, passwordForm.newPassword);
    setMessage({ type: "success", text: "Password changed successfully" });
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setChangePasswordDialog(false);
    setTimeout(() => setMessage(null), 3000);
  };

  const loadUserForEdit = (userId: string) => {
    const userToEdit = users.find((u) => u.id === userId);
    if (userToEdit) {
      setEditUserForm({
        email: userToEdit.email,
        name: userToEdit.name,
        role: userToEdit.role,
      });
      setEditUserDialog(userId);
    }
  };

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

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold">Settings</h1>
                <p className="text-sm text-slate-600">
                  Manage your account and users
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={logout}>
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        {message && (
          <div
            className={`mb-6 flex items-center gap-2 rounded-lg p-4 ${
              message.type === "success"
                ? "bg-green-50 text-green-700"
                : "bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <Check className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {message.text}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Your Profile
              </CardTitle>
              <CardDescription>Your account information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-lg font-semibold">{user.name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <Badge
                    variant={user.role === "admin" ? "default" : "secondary"}
                    className="mt-1"
                  >
                    <Shield className="mr-1 h-3 w-3" />
                    {user.role === "admin" ? "Administrator" : "Sales"}
                  </Badge>
                </div>
              </div>

              <Separator />

              <Dialog open={changePasswordDialog} onOpenChange={setChangePasswordDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Key className="mr-2 h-4 w-4" />
                    Change Password
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Change Password</DialogTitle>
                    <DialogDescription>
                      Enter your current password and a new password
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Current Password</Label>
                      <Input
                        type="password"
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>New Password</Label>
                      <Input
                        type="password"
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Confirm New Password</Label>
                      <Input
                        type="password"
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleChangePassword}>Change Password</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* User Management - Admin Only */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      User Management
                    </CardTitle>
                    <CardDescription>Manage system users</CardDescription>
                  </div>
                  <Dialog open={newUserDialog} onOpenChange={setNewUserDialog}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Add User
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New User</DialogTitle>
                        <DialogDescription>
                          Create a new user account
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Name</Label>
                          <Input
                            value={newUserForm.name}
                            onChange={(e) =>
                              setNewUserForm({ ...newUserForm, name: e.target.value })
                            }
                            placeholder="John Doe"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Email</Label>
                          <Input
                            type="email"
                            value={newUserForm.email}
                            onChange={(e) =>
                              setNewUserForm({ ...newUserForm, email: e.target.value })
                            }
                            placeholder="john@glassbox.id"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Password</Label>
                          <Input
                            type="password"
                            value={newUserForm.password}
                            onChange={(e) =>
                              setNewUserForm({ ...newUserForm, password: e.target.value })
                            }
                            placeholder="Min. 6 characters"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Role</Label>
                          <Select
                            value={newUserForm.role}
                            onValueChange={(v) =>
                              setNewUserForm({ ...newUserForm, role: v as UserRole })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="sales">Sales</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button onClick={handleAddUser}>Create User</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead className="w-20"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{u.name}</p>
                              <p className="text-xs text-muted-foreground">{u.email}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={u.role === "admin" ? "default" : "secondary"}>
                              {u.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Dialog
                                open={editUserDialog === u.id}
                                onOpenChange={(open) => {
                                  if (open) {
                                    loadUserForEdit(u.id);
                                  } else {
                                    setEditUserDialog(null);
                                  }
                                }}
                              >
                                <DialogTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Edit User</DialogTitle>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label>Name</Label>
                                      <Input
                                        value={editUserForm.name}
                                        onChange={(e) =>
                                          setEditUserForm({ ...editUserForm, name: e.target.value })
                                        }
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Email</Label>
                                      <Input
                                        type="email"
                                        value={editUserForm.email}
                                        onChange={(e) =>
                                          setEditUserForm({ ...editUserForm, email: e.target.value })
                                        }
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Role</Label>
                                      <Select
                                        value={editUserForm.role}
                                        onValueChange={(v) =>
                                          setEditUserForm({ ...editUserForm, role: v as UserRole })
                                        }
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="admin">Admin</SelectItem>
                                          <SelectItem value="sales">Sales</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button onClick={() => handleUpdateUser(u.id)}>
                                      Save Changes
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteUser(u.id)}
                                disabled={u.id === user.id}
                              >
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Permissions Info */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Role Permissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge>Admin</Badge>
                </div>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Create and manage quotations</li>
                  <li>• View all quotations from all users</li>
                  <li>• See full revenue breakdown (including Sales commission)</li>
                  <li>• Manage inventory and partners</li>
                  <li>• Manage users and settings</li>
                </ul>
              </div>
              <div className="rounded-lg border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="secondary">Sales</Badge>
                </div>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Create and manage quotations</li>
                  <li>• View only their own quotations</li>
                  <li>• See limited revenue breakdown (Glassbox, Venue, Partner only)</li>
                  <li>• Cannot access inventory management</li>
                  <li>• Cannot manage other users</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
