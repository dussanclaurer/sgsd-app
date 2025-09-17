// app/admin/usuarios/page.tsx

"use client";

import { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import { PlusCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface User {
  id: string;
  nombre: string;
  nombre_usuario: string;
  activo: boolean;
  rol: { id: number; nombre: string };
}
interface Role {
  id: number;
  nombre: string;
}

export default function GestionUsuariosPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    const token = localStorage.getItem('authToken');
    try {
      const [usersRes, rolesRes] = await Promise.all([
        fetch('/api/usuarios', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/roles', { headers: { 'Authorization': `Bearer ${token}` } }),
      ]);
      const usersData = await usersRes.json();
      const rolesData = await rolesRes.json();
      setUsers(usersData);
      setRoles(rolesData);
    } catch (error) {
      toast.error("Error al cargar los datos.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleUserStatus = async (user: User) => {
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/usuarios/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ activo: !user.activo }),
      });
      if (!response.ok) throw new Error("No se pudo actualizar el estado.");
      toast.success(`Usuario ${user.nombre} ${!user.activo ? 'activado' : 'desactivado'}.`);
      fetchData(); // Recargar la lista de usuarios
    } catch (error) {
    if (error instanceof Error) {
        toast.error(error.message);
    } else {
        toast.error("Ocurrió un error inesperado.");
    }
}
  };

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = localStorage.getItem('authToken');
    const formData = new FormData(event.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const response = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          nombre: data.nombre,
          nombre_usuario: data.nombre_usuario,
          password: data.password,
          rol_id: parseInt(data.rol_id as string),
        }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "No se pudo crear el usuario.");
      }
      toast.success(`Usuario ${data.nombre} creado exitosamente.`);
      setIsDialogOpen(false); 
      fetchData(); 
    } catch (error) {
    if (error instanceof Error) {
        toast.error(error.message);
    } else {
        toast.error("Ocurrió un error inesperado.");
    }
}
  };

  if (isLoading) return <p>Cargando usuarios...</p>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Gestión de Usuarios</CardTitle>
          <CardDescription>Añade, activa o desactiva usuarios del sistema.</CardDescription>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><PlusCircle className="mr-2 h-4 w-4" />Añadir Usuario</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Crear Nuevo Usuario</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateUser} className="space-y-4">
              {/* Formulario de creación */}
              <div className="space-y-2">
                <Label htmlFor="nombre">Nombre Completo</Label>
                <Input id="nombre" name="nombre" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nombre_usuario">Nombre de Usuario</Label>
                <Input id="nombre_usuario" name="nombre_usuario" required />
              </div>
               <div className="space-y-2">
                <Label htmlFor="password">Contraseña Temporal</Label>
                <Input id="password" name="password" type="password" required />
              </div>
              <div className="space-y-2">
                 <Label htmlFor="rol_id">Rol</Label>
                 <Select name="rol_id" required>
                    <SelectTrigger><SelectValue placeholder="Seleccionar rol" /></SelectTrigger>
                    <SelectContent>
                      {roles.map(rol => (
                        <SelectItem key={rol.id} value={rol.id.toString()}>
                          {rol.nombre.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                 </Select>
              </div>
              <DialogFooter>
                <Button type="submit">Crear Usuario</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre Completo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map(user => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">{user.nombre}</TableCell>
                <TableCell className="capitalize">{user.rol.nombre.replace('_', ' ')}</TableCell>
                <TableCell>
                  <Badge variant={user.activo ? 'default' : 'destructive'}>
                    {user.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Switch
                    checked={user.activo}
                    onCheckedChange={() => handleToggleUserStatus(user)}
                    aria-label="Activar o desactivar usuario"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}