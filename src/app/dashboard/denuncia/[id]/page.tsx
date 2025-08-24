"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface DenunciaDetalle {
  id: string;
  codigo_denuncia: string;
  estado: string;
  falta: string;
  relato_hechos: string;
  denunciantes: any; 
  denunciados: any;
  fecha_creacion: string;
}

export default function DenunciaDetailPage() {
  const [denuncia, setDenuncia] = useState<DenunciaDetalle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const params = useParams(); 
  const router = useRouter();
  const id = params.id as string;

  useEffect(() => {
    if (!id) return;
    const fetchDenuncia = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const response = await fetch(`/api/denuncias/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) {
          throw new Error('La denuncia no existe o no tienes permiso para verla.');
        }

        const data = await response.json();
        setDenuncia(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDenuncia();
  }, [id, router]);

  const handleUpdateState = async (newState: 'admitida' | 'rechazada') => {
    const token = localStorage.getItem('authToken');
    try {
      const response = await fetch(`/api/denuncias/${id}/estado`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ estado: newState }),
      });

      if (!response.ok) {
        throw new Error('No se pudo actualizar el estado.');
      }

      const updatedDenuncia = await response.json();
      setDenuncia(updatedDenuncia); 
      alert(`Denuncia ${newState} correctamente.`);

    } catch (err: any) {
      alert(err.message);
    }
  };


  if (isLoading) return <p style={styles.message}>Cargando detalles...</p>;
  if (error) return <p style={styles.message}>{error}</p>;
  if (!denuncia) return <p style={styles.message}>Denuncia no encontrada.</p>;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <Link href="/dashboard" style={styles.backLink}>← Volver al Dashboard</Link>
        <h1>Detalles de la Denuncia: {denuncia.codigo_denuncia}</h1>
      </header>

      <main style={styles.main}>
        {/* Sección de acciones */}
        {denuncia.estado === 'observacion' && (
          <div style={{ ...styles.card, ...styles.actionsCard }}>
            <h2>Acciones</h2>
            <p>La denuncia está en observación. Puede admitirla para continuar la investigación o rechazarla.</p>
            <div>
              <button onClick={() => handleUpdateState('admitida')} style={{...styles.button, ...styles.admitirButton}}>Admitir Denuncia</button>
              <button onClick={() => handleUpdateState('rechazada')} style={{...styles.button, ...styles.rechazarButton}}>Rechazar Denuncia</button>
            </div>
          </div>
        )}
        
        {/* Sección de información */}
        <div style={styles.card}>
          <h2>Información del Caso</h2>
          <p><strong>Estado Actual:</strong> <span style={styles.statusBadge}>{denuncia.estado.replace('_', ' ')}</span></p>
          <p><strong>Tipo de Falta:</strong> {denuncia.falta}</p>
          <p><strong>Fecha de Registro:</strong> {new Date(denuncia.fecha_creacion).toLocaleString()}</p>
          <hr style={styles.hr}/>
          <h3>Denunciante(s)</h3>
          <pre style={styles.pre}>{JSON.stringify(denuncia.denunciantes, null, 2)}</pre>
          <h3>Denunciado(s)</h3>
          <pre style={styles.pre}>{JSON.stringify(denuncia.denunciados, null, 2)}</pre>
          <hr style={styles.hr}/>
          <h3>Relato de los Hechos</h3>
          <p>{denuncia.relato_hechos}</p>
        </div>
      </main>
    </div>
  );
}

const styles = {
    page: { fontFamily: 'sans-serif', backgroundColor: '#f0f2f5', minHeight: '100vh' },
    header: { padding: '1rem 2rem', backgroundColor: 'white', borderBottom: '1px solid #ddd' },
    backLink: { textDecoration: 'none', color: '#555', marginBottom: '1rem', display: 'inline-block' },
    main: { padding: '2rem' },
    card: { backgroundColor: 'white', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', marginBottom: '2rem' },
    actionsCard: { backgroundColor: '#eef2f7' },
    button: { padding: '0.8rem 1.5rem', border: 'none', borderRadius: '5px', cursor: 'pointer', color: 'white', marginRight: '1rem' },
    admitirButton: { backgroundColor: '#28a745' },
    rechazarButton: { backgroundColor: '#dc3545' },
    statusBadge: { padding: '0.3rem 0.6rem', borderRadius: '12px', color: 'white', backgroundColor: '#6c757d', textTransform: 'capitalize' },
    hr: { border: 'none', borderTop: '1px solid #eee', margin: '1.5rem 0' },
    pre: { backgroundColor: '#f8f9fa', padding: '1rem', borderRadius: '4px', whiteSpace: 'pre-wrap' },
    message: { textAlign: 'center', fontSize: '1.2rem', padding: '4rem' }
};