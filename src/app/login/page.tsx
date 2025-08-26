"use client"; 

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [nombre_usuario, setNombreUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null); 
  const router = useRouter(); 

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault(); 
    setError(null); 

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nombre_usuario, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Algo salió mal');
      }

      localStorage.setItem('authToken', data.token);
      router.push('/dashboard');
      
    } catch (err: any) {
      setError(err.message);
    }
  };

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

const styles = {
  container: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f0f2f5' } as React.CSSProperties,
  form: { padding: '40px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', width: '350px' } as React.CSSProperties,
  title: { textAlign: 'center' as const, marginBottom: '24px', color: '#333' } as React.CSSProperties,
  inputGroup: { marginBottom: '20px' } as React.CSSProperties,
  label: { display: 'block', marginBottom: '8px', color: '#555' } as React.CSSProperties,
  input: { width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' } as React.CSSProperties,
  button: { width: '100%', padding: '12px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '16px' } as React.CSSProperties,
  error: { color: 'red', textAlign: 'center' as const, marginBottom: '16px' } as React.CSSProperties
};