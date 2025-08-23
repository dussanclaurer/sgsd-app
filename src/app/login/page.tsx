// app/login/page.tsx

"use client"; // Directiva necesaria para usar hooks de React (useState, etc.)

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  // Estados para guardar lo que el usuario escribe en los campos del formulario
  const [nombre_usuario, setNombreUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null); // Estado para manejar mensajes de error

  const router = useRouter(); // Hook para redirigir al usuario

  // --- Función que se ejecuta al enviar el formulario ---
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); // Evita que la página se recargue al enviar
    setError(null); // Limpia errores anteriores

    try {
      // Hacemos la llamada a nuestra API de login
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nombre_usuario, password }),
      });

      const data = await response.json();

      // Si la respuesta no es exitosa (ej: status 401), mostramos el error
      if (!response.ok) {
        throw new Error(data.error || 'Algo salió mal');
      }

      // --- ÉXITO ---
      // Si el login es correcto, la API nos devuelve un token
      console.log('¡Login exitoso! Token:', data.token);
      alert('¡Inicio de sesión exitoso!');

      // En una aplicación real, guardaríamos el token (ej: en cookies)
      // y redirigiríamos al usuario al panel principal.
      // router.push('/dashboard'); 

    } catch (err: any) {
      // Si ocurre un error, lo mostramos al usuario
      console.error(err);
      setError(err.message);
    }
  };

  // --- Estructura visual del componente (JSX) ---
  return (
    <div style={styles.container}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <h1 style={styles.title}>Iniciar Sesión</h1>
        
        <div style={styles.inputGroup}>
          <label htmlFor="username" style={styles.label}>Nombre de Usuario</label>
          <input
            id="username"
            type="text"
            value={nombre_usuario}
            onChange={(e) => setNombreUsuario(e.target.value)}
            required
            style={styles.input}
          />
        </div>
        
        <div style={styles.inputGroup}>
          <label htmlFor="password" style={styles.label}>Contraseña</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={styles.input}
          />
        </div>

        {/* Mostramos el mensaje de error si existe */}
        {error && <p style={styles.error}>{error}</p>}
        
        <button type="submit" style={styles.button}>
          Ingresar
        </button>
      </form>
    </div>
  );
}

// Estilos básicos para que no se vea tan simple
const styles = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f0f2f5' },
  form: { padding: '40px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', width: '350px' },
  title: { textAlign: 'center', marginBottom: '24px', color: '#333' },
  inputGroup: { marginBottom: '20px' },
  label: { display: 'block', marginBottom: '8px', color: '#555' },
  input: { width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' },
  button: { width: '100%', padding: '12px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '16px' },
  error: { color: 'red', textAlign: 'center', marginBottom: '16px' }
};