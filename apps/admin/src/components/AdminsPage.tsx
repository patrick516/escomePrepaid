import { useCallback, useEffect, useState } from "react";
import type { Admin, AdminSummary } from "shared";
import { deleteAdmin, getAdmins, UnauthorizedError } from "../api";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "./ui/table";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { CreateAdminDialog } from "./CreateAdminDialog";

const regionLabel = (r: AdminSummary["region"]) =>
  r ? r.charAt(0) + r.slice(1).toLowerCase() : "—";

export function AdminsPage({
  currentAdmin,
  onSessionExpired,
}: {
  currentAdmin: Admin;
  onSessionExpired: () => void;
}) {
  const [admins, setAdmins] = useState<AdminSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(() => {
    return getAdmins()
      .then((list) => {
        setAdmins(list);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) {
          onSessionExpired();
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load admins");
      })
      .finally(() => setLoading(false));
  }, [onSessionExpired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(admin: AdminSummary) {
    const ok = window.confirm(`Remove ${admin.email}? They will no longer be able to sign in.`);
    if (!ok) return;
    try {
      await deleteAdmin(admin.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete admin");
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Admin Accounts</CardTitle>
            <p className="mt-1 text-sm text-gray-500">
              Region Admins only see data for their own region. Passwords are never shown or
              stored in readable form.
            </p>
          </div>
          <Button onClick={() => setDialogOpen(true)}>Add Region Admin</Button>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <p className="p-6 text-gray-500">Loading...</p>
          ) : error ? (
            <p className="p-6 text-red-600">{error}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Region</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {admins.map((a) => {
                  const isSelf = a.id === currentAdmin.id;
                  const isSuper = a.role === "SUPER_ADMIN";
                  const deletable = !isSelf && !isSuper;
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium text-gray-900">
                        {a.email}
                        {isSelf && (
                          <span className="ml-2 text-xs text-gray-400">(you)</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={isSuper ? "pending" : "active"}>
                          {isSuper ? "Super Admin" : "Region Admin"}
                        </Badge>
                      </TableCell>
                      <TableCell>{regionLabel(a.region)}</TableCell>
                      <TableCell>{new Date(a.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        {deletable ? (
                          <button
                            onClick={() => handleDelete(a)}
                            className="text-sm font-medium text-red-600 hover:text-red-700"
                          >
                            Remove
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">
                            {isSelf ? "Your account" : "Protected"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateAdminDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => load()}
      />
    </div>
  );
}
