// app/admin/usuarios/page.tsx

"use client";

import { useState, useEffect, FormEvent } from "react";
import { toast } from "sonner";
import {
  PlusCircle,
  Users,
  Search,
  Filter,
  Eye,
  EyeOff,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

  const [showForm, setShowForm] = useState(false);
  const [newUser, setNewUser] = useState({
    nombre: "",
    password: "",
    rol_id: "",
  });
  const [showPassword, setShowPassword] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
      const [usersRes, rolesRes] = await Promise.all([
        fetch("/api/usuarios", { credentials: "include" }),
        fetch("/api/roles", { credentials: "include" }),
      ]);

      // Verificar que las respuestas sean exitosas
      if (!usersRes.ok) {
        console.error(
          "Error al cargar usuarios:",
          usersRes.status,
          usersRes.statusText,
        );
        toast.error(
          `Error al cargar usuarios: ${usersRes.status === 401 ? "No autorizado" : "Error del servidor"}`,
        );
        return;
      }

      if (!rolesRes.ok) {
        console.error(
          "Error al cargar roles:",
          rolesRes.status,
          rolesRes.statusText,
        );
        toast.error(
          `Error al cargar roles: ${rolesRes.status === 401 ? "No autorizado" : "Error del servidor"}`,
        );
        return;
      }

      const usersData = await usersRes.json();
      const rolesData = await rolesRes.json();

      // Verificar que los datos sean arrays
      if (!Array.isArray(usersData)) {
        console.error("Los datos de usuarios no son un array:", usersData);
        toast.error("Error: Datos de usuarios inválidos");
        return;
      }

      if (!Array.isArray(rolesData)) {
        console.error("Los datos de roles no son un array:", rolesData);
        toast.error("Error: Datos de roles inválidos");
        return;
      }

      setUsers(usersData);
      setFilteredUsers(usersData);
      setRoles(rolesData);
    } catch (error) {
      console.error("Error en fetchData:", error);
      toast.error("Error al cargar los datos.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(
        (user) =>
          user.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.nombre_usuario.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (roleFilter !== "all") {
      filtered = filtered.filter((user) => user.rol.nombre === roleFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((user) =>
        statusFilter === "active" ? user.activo : !user.activo,
      );
    }

    setFilteredUsers(filtered);
  }, [searchTerm, roleFilter, statusFilter, users]);

  const handleToggleUserStatus = async (user: User) => {
    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
      const response = await fetch(`/api/usuarios/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ activo: !user.activo }),
      });
      if (!response.ok) throw new Error("No se pudo actualizar el estado.");
      toast.success(
        `Usuario ${user.nombre} ${!user.activo ? "activado" : "desactivado"} correctamente.`,
      );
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

    try {
      // PROTECCIÓN CSRF: httpOnly cookies se envían automáticamente
      const response = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          nombre: newUser.nombre,
          password: newUser.password,
          rol_id: parseInt(newUser.rol_id),
        }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "No se pudo crear el usuario.");
      }
      toast.success(`Usuario ${newUser.nombre} creado exitosamente.`);

      setNewUser({
        nombre: "",
        password: "",
        rol_id: "",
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
      case "administrador":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "encargado_fiscalizacion":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "tecnico_control":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center space-y-4">
          <div className="relative w-12 h-12 mx-auto">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-700 opacity-20 blur-md"></div>
            <div className="relative w-12 h-12 border-[3px] border-purple-200/30 border-t-purple-600 rounded-full animate-spin"></div>
          </div>
          <p className="text-purple-700 font-semibold text-[15px]">
            Cargando usuarios...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section - Estilo iOS */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-[28px] font-bold tracking-tight text-purple-900">
            Gestión de Usuarios
          </h2>
          <p className="text-purple-700/70 text-[16px]">
            Administra los usuarios y permisos del sistema
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-gradient-to-br from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold px-5"
        >
          {showForm ? (
            <>Cancelar</>
          ) : (
            <>
              <UserPlus className="mr-2 h-5 w-5" strokeWidth={2} />
              Nuevo Usuario
            </>
          )}
        </Button>
      </div>

      {/* Formulario de Nuevo Usuario - Estilo iOS */}
      {showForm && (
        <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(139,92,246,0.1)] rounded-[24px] overflow-hidden">
          <CardHeader className="bg-gradient-to-br from-purple-50/60 via-violet-50/40 to-purple-50/60 backdrop-blur-xl border-b border-purple-200/30 py-6 px-7">
            <CardTitle className="text-purple-900 flex items-center gap-2.5 text-[20px] font-bold tracking-tight">
              <PlusCircle className="h-5 w-5" strokeWidth={1.8} />
              Crear Nuevo Usuario
            </CardTitle>
            <CardDescription className="text-purple-700/70 text-[14px] mt-1.5">
              Complete la información para agregar un nuevo usuario al sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="p-7">
            <form onSubmit={handleCreateUser} className="space-y-5">
              <div className="space-y-2.5">
                <Label
                  htmlFor="nombre"
                  className="text-purple-900 font-bold text-[14px]"
                >
                  Nombre Completo
                </Label>
                <Input
                  id="nombre"
                  value={newUser.nombre}
                  onChange={(e) =>
                    setNewUser({ ...newUser, nombre: e.target.value })
                  }
                  required
                  className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 h-[48px] px-4 rounded-[12px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-purple-400/50"
                  placeholder="Ingrese el nombre completo (el usuario se generará automáticamente)"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <Label
                    htmlFor="password"
                    className="text-purple-900 font-bold text-[14px]"
                  >
                    Contraseña Temporal
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={newUser.password}
                      onChange={(e) =>
                        setNewUser({ ...newUser, password: e.target.value })
                      }
                      required
                      className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 h-[48px] px-4 pr-12 rounded-[12px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300 border shadow-sm focus:shadow-md hover:border-purple-400/50"
                      placeholder="Establezca una contraseña temporal"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-purple-500 hover:text-purple-700 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" strokeWidth={2} />
                      ) : (
                        <Eye className="h-4 w-4" strokeWidth={2} />
                      )}
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5">
                  <Label
                    htmlFor="rol_id"
                    className="text-purple-900 font-bold text-[14px]"
                  >
                    Rol del Usuario
                  </Label>
                  <Select
                    value={newUser.rol_id}
                    onValueChange={(value) =>
                      setNewUser({ ...newUser, rol_id: value })
                    }
                  >
                    <SelectTrigger className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] h-[48px] rounded-[12px] focus:ring-0 focus:border-purple-500/60">
                      <SelectValue placeholder="Seleccionar rol" />
                    </SelectTrigger>
                    {/*FIXME: agregar el rol administrador también dentro de las opciones */}
                    <SelectContent className="rounded-[12px] border-purple-200/30">
                      {roles.map((rol) => (
                        <SelectItem
                          key={rol.id}
                          value={rol.id.toString()}
                          className="text-[14px]"
                        >
                          <span className="capitalize">
                            {rol.nombre.replace("_", " ")}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  className="bg-gradient-to-br from-purple-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold px-5"
                >
                  <UserPlus className="mr-2 h-4 w-4" strokeWidth={2} />
                  Crear Usuario
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="border-purple-300/40 text-purple-700 hover:bg-purple-50/80 h-[48px] rounded-[12px] shadow-sm hover:shadow-md transition-all duration-300 text-[15px] font-semibold px-5"
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Sección de Filtros - Estilo iOS */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(139,92,246,0.06)] rounded-[24px] overflow-hidden">
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search
                className="absolute left-3.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-purple-500"
                strokeWidth={2}
              />
              <Input
                placeholder="Buscar usuarios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] placeholder:text-purple-400/60 h-[44px] rounded-[12px] focus:ring-0 focus:border-purple-500/60 focus:bg-white/90 transition-all duration-300"
              />
            </div>

            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] h-[44px] rounded-[12px]">
                <SelectValue placeholder="Todos los roles" />
              </SelectTrigger>
              <SelectContent className="rounded-[12px]">
                <SelectItem value="all">Todos los roles</SelectItem>
                {roles.map((rol) => (
                  <SelectItem key={rol.id} value={rol.nombre}>
                    {rol.nombre
                      .replace("_", " ")
                      .replace(/\b\w/g, (l) => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="bg-white/70 backdrop-blur-sm border-purple-300/30 text-purple-900 text-[15px] h-[44px] rounded-[12px]">
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent className="rounded-[12px]">
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="active">Solo activos</SelectItem>
                <SelectItem value="inactive">Solo inactivos</SelectItem>
              </SelectContent>
            </Select>

            {/* Results Counter */}
            <div className="flex items-center justify-center bg-white/70 backdrop-blur-sm border border-purple-300/30 rounded-[12px] px-4">
              <span className="text-[14px] text-purple-700 font-bold">
                {filteredUsers.length} usuario
                {filteredUsers.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de Usuarios - Estilo iOS */}
      <Card className="border-white/40 bg-white/50 backdrop-blur-2xl shadow-[0_8px_32px_rgba(139,92,246,0.1)] rounded-[24px] overflow-hidden">
        <CardHeader className="bg-gradient-to-br from-purple-50/60 via-violet-50/40 to-purple-50/60 backdrop-blur-xl border-b border-purple-200/30 py-6 px-7">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[20px] text-purple-900 font-bold tracking-tight">
                Lista de Usuarios
              </CardTitle>
              <CardDescription className="text-purple-700/70 text-[14px] mt-1.5">
                Gestiona el estado y permisos de los usuarios del sistema
              </CardDescription>
            </div>
            <div className="p-2.5 bg-purple-100/60 backdrop-blur-sm rounded-[12px]">
              <Users className="h-6 w-6 text-purple-700" strokeWidth={1.8} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/*POR HACER: Aunque en base de datos no lo tienes, es muy importante tener la fecha del registro y/o actualización */}
          <Table>
            <TableHeader className="bg-purple-50/30">
              <TableRow>
                <TableHead className="text-purple-900 font-bold text-[14px]">
                  Usuario
                </TableHead>
                <TableHead className="text-purple-900 font-bold text-[14px]">
                  Rol
                </TableHead>
                <TableHead className="text-purple-900 font-bold text-[14px]">
                  Estado
                </TableHead>
                <TableHead className="text-purple-900 font-bold text-[14px] text-right">
                  Acción
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <TableRow
                    key={user.id}
                    className="hover:bg-purple-50/20 transition-colors"
                  >
                    <TableCell>
                      <div>
                        <p className="font-bold text-purple-900 text-[15px]">
                          {user.nombre}
                        </p>
                        <p className="text-[13px] text-purple-600/70">
                          @{user.nombre_usuario}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`flex items-center gap-1.5 w-fit ${getRoleBadgeColor(user.rol.nombre)} rounded-[8px] px-2.5 py-1.5 shadow-sm text-[12px] font-semibold`}
                      >
                        <span className="capitalize">
                          {user.rol.nombre.replace("_", " ")}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={user.activo ? "default" : "destructive"}
                        className="flex items-center gap-1.5 w-fit rounded-[8px] px-2.5 py-1.5 shadow-sm text-[12px] font-semibold"
                      >
                        {user.activo ? (
                          <>
                            <div className="w-2 h-2 bg-green-500 rounded-full shadow-sm"></div>
                            Activo
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 bg-red-500 rounded-full shadow-sm"></div>
                            Inactivo
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        <span className="text-[13px] text-purple-600/60 font-medium">
                          {user.activo ? "Desactivar" : "Activar"}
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
                  <TableCell colSpan={4} className="text-center py-16">
                    <div className="p-4 bg-purple-100/40 backdrop-blur-sm rounded-[16px] mx-auto inline-block mb-4">
                      <Users
                        className="h-16 w-16 text-purple-400"
                        strokeWidth={1.5}
                      />
                    </div>
                    <p className="text-purple-700/70 text-[16px] font-bold">
                      No se encontraron usuarios
                    </p>
                    <p className="text-purple-600/50 text-[14px] mt-2">
                      {users.length === 0
                        ? "No hay usuarios registrados"
                        : "Prueba ajustando los filtros"}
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

