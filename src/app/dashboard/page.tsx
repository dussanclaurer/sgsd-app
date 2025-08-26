"use client";

import { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link'; // <-- 1. IMPORTAR LINK

interface Denuncia {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  fecha_creacion: string;
}

export default function DashboardPage() {
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchDenuncias = async () => {
      const token = localStorage.getItem('authToken');

      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const response = await fetch('/api/denuncias', {
          headers: {
            'Authorization': `Bearer ${token}`, 
          },
        });

        if (!response.ok) {
          throw new Error('No se pudo cargar la información.');
        }

        const data = await response.json();
        setDenuncias(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDenuncias();
  }, [router]);

  const handleCreateDenuncia = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const token = localStorage.getItem('authToken');
    const formData = new FormData(event.currentTarget);
    
    const nuevaDenuncia = {
        denunciantes: [{ nombre: formData.get('denunciante') }],
        denunciados: [{ nombre: formData.get('denunciado') }],
        relato_hechos: formData.get('relato'),
        falta: formData.get('falta'),
    };

    try {
        const response = await fetch('/api/denuncias', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(nuevaDenuncia),
        });

        if (!response.ok) {
            throw new Error('Error al crear la denuncia');
        }

        const createdDenuncia = await response.json();
        setDenuncias([createdDenuncia, ...denuncias]);
        (event.target as HTMLFormElement).reset(); 

    } catch (error: any) {
        alert(error.message);
    }
  };

  if (isLoading) return <p>Cargando...</p>;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <h1>Panel de Fiscalización</h1>
        <button onClick={() => {
            localStorage.removeItem('authToken');
            router.push('/login');
        }} style={styles.logoutButton}>Cerrar Sesión</button>
      </header>

      <main style={styles.main}>
        {/* Sección para crear nueva denuncia */}
        <div style={styles.card}>
          <h2>Registrar Nueva Denuncia</h2>
          <form onSubmit={handleCreateDenuncia}>
            <input name="denunciante" placeholder="Nombre del denunciante" required style={styles.input} />
            <input name="denunciado" placeholder="Nombre del denunciado" required style={styles.input} />
            <textarea name="relato" placeholder="Relato de los hechos" required style={styles.textarea}></textarea>
            <select name="falta" required style={styles.input}>
              <option value="leve">Leve</option>
              <option value="grave">Grave</option>
              <option value="gravisima">Gravísima</option>
            </select>
            <button type="submit" style={styles.button}>Crear Denuncia</button>
          </form>
        </div>

        {/* Sección para listar denuncias existentes */}
        <div style={styles.card}>
          <h2>Historial de Denuncias</h2>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Código</th>
                <th>Estado</th>
                <th>Tipo de Falta</th>
                <th>Fecha de Creación</th>
              </tr>
            </thead>
            <tbody>
              {denuncias.map((d) => (
                <tr key={d.id} style={styles.tableRow}>
                  <td>
                    <Link href={`/dashboard/denuncia/${d.id}`} style={styles.link}>
                      {d.codigo_denuncia}
                    </Link>
                  </td>
                  <td>{d.estado}</td>
                  <td>{d.falta}</td>
                  <td>{new Date(d.fecha_creacion).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

const styles = {
    page: { fontFamily: 'sans-serif', backgroundColor: '#f0f2f5' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 2rem', backgroundColor: 'white', borderBottom: '1px solid #ddd' },
    logoutButton: { padding: '0.5rem 1rem', border: 'none', backgroundColor: '#dc3545', color: 'white', borderRadius: '5px', cursor: 'pointer' },
    main: { padding: '2rem' },
    card: { backgroundColor: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '2rem' },
    input: { display: 'block', width: '100%', padding: '0.8rem', marginBottom: '1rem', border: '1px solid #ccc', borderRadius: '4px' },
    textarea: { display: 'block', width: '100%', padding: '0.8rem', marginBottom: '1rem', border: '1px solid #ccc', borderRadius: '4px', minHeight: '100px' },
    button: { padding: '0.8rem 1.5rem', border: 'none', backgroundColor: '#007bff', color: 'white', borderRadius: '5px', cursor: 'pointer' },
    table: { width: '100%', borderCollapse: 'collapse' as 'collapse', marginTop: '1rem' },
    tableRow: { cursor: 'pointer' },
    link: { textDecoration: 'none', color: '#007bff', fontWeight: 'bold' },
};