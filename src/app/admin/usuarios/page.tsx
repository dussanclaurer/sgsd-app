// app/admin/usuarios/page.tsx

"use client";

import { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import { PlusCircle, Users, Search, Filter, Eye, EyeOff, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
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
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Estado para el formulario de nuevo usuario
  const [showForm, setShowForm] = useState(false);
  const [newUser, setNewUser] = useState({
    nombre: "",
    nombre_usuario: "",
    password: "",
    rol_id: ""
  });
  const [showPassword, setShowPassword] = useState(false);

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
      setFilteredUsers(usersData);
      setRoles(rolesData);
    } catch {
      toast.error("Error al cargar los datos.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtrado de usuarios
  useEffect(() => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.nombre_usuario.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (roleFilter !== "all") {
      filtered = filtered.filter(user => user.rol.nombre === roleFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(user => 
        statusFilter === "active" ? user.activo : !user.activo
      );
    }

    setFilteredUsers(filtered);
  }, [searchTerm, roleFilter, statusFilter, users]);

  const handleToggleUserStatus = async (user: User) => {
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/usuarios/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ activo: !user.activo }),
      });
      if (!response.ok) throw new Error("No se pudo actualizar el estado.");
      toast.success(`Usuario ${user.nombre} ${!user.activo ? 'activado' : 'desactivado'} correctamente.`);
      fetchData();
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

    try {
      const response = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          nombre: newUser.nombre,
          nombre_usuario: newUser.nombre_usuario,
          password: newUser.password,
          rol_id: parseInt(newUser.rol_id),
        }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "No se pudo crear el usuario.");
      }
      toast.success(`Usuario ${newUser.nombre} creado exitosamente.`);
      
      // Reset form and hide it
      setNewUser({
        nombre: "",
        nombre_usuario: "",
        password: "",
        rol_id: ""
      });
      setShowForm(false);
      fetchData();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("Ocurrió un error inesperado.");
      }
    }
  };

  const getRoleBadgeColor = (rolNombre: string) => {
    switch (rolNombre) {
      case 'administrador':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'encargado_fiscalizacion':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'tecnico_control':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-purple-700 font-medium">Cargando usuarios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-purple-700 to-indigo-800 bg-clip-text text-transparent">
            Gestión de Usuarios
          </h2>
          <p className="text-purple-700/80 text-lg">
            Administra los usuarios y permisos del sistema
          </p>
        </div>
        <Button 
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 shadow-lg"
        >
          {showForm ? (
            <>Cancelar</>
          ) : (
            <>
              <UserPlus className="mr-2 h-5 w-5" />
              Nuevo Usuario
            </>
          )}
        </Button>
      </div>

      {/* Formulario de Nuevo Usuario */}
      {showForm && (
        <Card className="border-purple-200 bg-purple-50/50">
          <CardHeader>
            <CardTitle className="text-purple-900 flex items-center gap-2">
              <PlusCircle className="h-5 w-5" />
              Crear Nuevo Usuario
            </CardTitle>
            <CardDescription className="text-purple-700/80">
              Complete la información para agregar un nuevo usuario al sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre" className="text-purple-900 font-medium">
                    Nombre Completo
                  </Label>
                  <Input 
                    id="nombre"
                    value={newUser.nombre}
                    onChange={(e) => setNewUser({...newUser, nombre: e.target.value})}
                    required 
                    className="border-purple-300 focus:ring-2 focus:ring-purple-500"
                    placeholder="Ingrese el nombre completo"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nombre_usuario" className="text-purple-900 font-medium">
                    Nombre de Usuario
                  </Label>
                  <Input 
                    id="nombre_usuario"
                    value={newUser.nombre_usuario}
                    onChange={(e) => setNewUser({...newUser, nombre_usuario: e.target.value})}
                    required 
                    className="border-purple-300 focus:ring-2 focus:ring-purple-500"
                    placeholder="Ingrese el nombre de usuario"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-purple-900 font-medium">
                    Contraseña Temporal
                  </Label>
                  <div className="relative">
                    <Input 
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={newUser.password}
                      onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                      required 
                      className="border-purple-300 focus:ring-2 focus:ring-purple-500 pr-10"
                      placeholder="Establezca una contraseña temporal"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-purple-500 hover:text-purple-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rol_id" className="text-purple-900 font-medium">
                    Rol del Usuario
                  </Label>
                  <Select 
                    value={newUser.rol_id} 
                    onValueChange={(value) => setNewUser({...newUser, rol_id: value})}
                  >
                    <SelectTrigger className="border-purple-300 focus:ring-2 focus:ring-purple-500">
                      <SelectValue placeholder="Seleccionar rol" />
                    </SelectTrigger>
                    {/*FIXME: agregar el rol administrador también dentro de las opciones */}
                    <SelectContent>
                      {roles.map(rol => (
                        <SelectItem key={rol.id} value={rol.id.toString()}>
                          <span className="capitalize">
                            {rol.nombre.replace('_', ' ')}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button 
                  type="submit" 
                  className="bg-gradient-to-r from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800"
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Crear Usuario
                </Button>
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="border-purple-300 text-purple-700 hover:bg-purple-50"
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filters Section */}
      <Card className="border-purple-200 bg-purple-50/50">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-purple-500" />
              <Input
                placeholder="Buscar usuarios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-purple-300 focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="border-purple-300 focus:ring-2 focus:ring-purple-500">
                <SelectValue placeholder="Todos los roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los roles</SelectItem>
                {roles.map(rol => (
                  <SelectItem key={rol.id} value={rol.nombre}>
                    {rol.nombre.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="border-purple-300 focus:ring-2 focus:ring-purple-500">
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="active">Solo activos</SelectItem>
                <SelectItem value="inactive">Solo inactivos</SelectItem>
              </SelectContent>
            </Select>

            {/* Results Counter */}
            <div className="flex items-center justify-center bg-white border border-purple-300 rounded-md px-4">
              <span className="text-sm text-purple-700 font-medium">
                {filteredUsers.length} usuario{filteredUsers.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="border-purple-200 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl text-purple-900">Lista de Usuarios</CardTitle>
              <CardDescription className="text-purple-700/80">
                Gestiona el estado y permisos de los usuarios del sistema
              </CardDescription>
            </div>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="h-6 w-6 text-purple-700" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/*TODO: Aunque en base de datos no lo tienes, es muy importante tener la fecha del registro y/o actualización */}
          <Table>
            <TableHeader className="bg-purple-50/50">
              <TableRow>
                <TableHead className="text-purple-900 font-semibold">Usuario</TableHead>
                <TableHead className="text-purple-900 font-semibold">Rol</TableHead>
                <TableHead className="text-purple-900 font-semibold">Estado</TableHead>
                <TableHead className="text-purple-900 font-semibold text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map(user => (
                  <TableRow key={user.id} className="hover:bg-purple-50/30 transition-colors">
                    <TableCell>
                      <div>
                        <p className="font-semibold text-purple-900">{user.nombre}</p>
                        <p className="text-sm text-purple-600/80">@{user.nombre_usuario}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant="outline" 
                        className={`flex items-center gap-1 w-fit ${getRoleBadgeColor(user.rol.nombre)}`}
                      >
                        <span className="capitalize">{user.rol.nombre.replace('_', ' ')}</span>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.activo ? 'default' : 'destructive'} className="flex items-center gap-1 w-fit">
                        {user.activo ? (
                          <>
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            Activo
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            Inactivo
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-sm text-purple-600/70">
                          {user.activo ? 'Desactivar' : 'Activar'}
                        </span>
                        <Switch
                          checked={user.activo}
                          onCheckedChange={() => handleToggleUserStatus(user)}
                          className="data-[state=checked]:bg-purple-600"
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12">
                    <Users className="h-16 w-16 text-purple-300 mx-auto mb-4" />
                    <p className="text-purple-700/60 text-lg font-medium">No se encontraron usuarios</p>
                    <p className="text-purple-600/50 text-sm mt-2">
                      {users.length === 0 ? 'No hay usuarios registrados' : 'Prueba ajustando los filtros'}
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}