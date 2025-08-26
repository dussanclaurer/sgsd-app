"use client";

import { useState, useEffect, FormEvent } from 'react'; // CORRECCIÓN: Se añadió FormEvent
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

interface Evidencia {
  id: string;
  url_archivo: string;
  nombre_archivo: string;
  descripcion: string;
  fecha_subida: string;
}

interface InformeFinal {
  id: string;
  contenido: string;
  fecha_creacion: string;
}

export default function DenunciaDetailPage() {
  const [denuncia, setDenuncia] = useState<DenunciaDetalle | null>(null);
  const [evidencias, setEvidencias] = useState<Evidencia[]>([]);
  const [informe, setInforme] = useState<InformeFinal | null>(null);
  const [informeContenido, setInformeContenido] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const router = useRouter();
  const params = useParams(); 
  const id = params.id as string;
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!id) return;
    const fetchData  = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/login');
        return;
      }

      try {
        const response = await fetch(`/api/denuncias/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` },
        });

        if (!response.ok) throw new Error('No se pudo cargar la denuncia.');
        const denunciaData = await response.json();
        setDenuncia(denunciaData);

        if (denunciaData.estado === 'admitida') {
          const evidenciasRes = await fetch(`/api/denuncias/${id}/evidencias`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (!evidenciasRes.ok) throw new Error('No se pudieron cargar las evidencias.');
          const evidenciasData = await evidenciasRes.json();
          setEvidencias(evidenciasData);

          const informeRes = await fetch(`/api/denuncias/${id}/informe`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          if (informeRes.status === 200) {
            const informeData = await informeRes.json();
            setInforme(informeData);
          }
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData ();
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

  const handleEvidenceSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      alert('Por favor, selecciona un archivo.');
      return;
    }

    const token = localStorage.getItem('authToken');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('description', description);

    try {
      const response = await fetch(`/api/denuncias/${id}/evidencias`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al subir el archivo.');
      }

      const newEvidence = await response.json();
      setEvidencias([newEvidence, ...evidencias]);
      setFile(null); 
      setDescription(''); 
      alert('Evidencia subida correctamente.');

    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReportSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const token = localStorage.getItem('authToken');

    try {
      const response = await fetch(`/api/denuncias/${id}/informe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ contenido: informeContenido }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Error al guardar el informe.');
      }

      const nuevoInforme = await response.json();
      setInforme(nuevoInforme); 
      alert('Informe final guardado correctamente.');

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

        {denuncia.estado === 'admitida' && (
          <>
            <div style={{...styles.card, ...styles.actionsCard}}>
              <h2>Cargar Evidencia</h2>
              <form onSubmit={handleEvidenceSubmit}>
                <div style={styles.inputGroup}>
                  <label htmlFor="file-upload">Seleccionar archivo</label>
                  <input id="file-upload" type="file" onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)} required style={styles.input}/>
                </div>
                <div style={styles.inputGroup}>
                  <label htmlFor="description">Descripción</label>
                  <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descripción de la evidencia" style={styles.textarea}></textarea>
                </div>
                <button type="submit" style={styles.button}>Subir Evidencia</button>
              </form>
            </div>

            <div style={styles.card}>
              <h2>Evidencias del Caso</h2>
              {evidencias.length > 0 ? (
                <ul style={styles.evidenceList}>
                  {evidencias.map((ev) => (
                    <li key={ev.id} style={styles.evidenceItem}>
                      <a href={ev.url_archivo} target="_blank" rel="noopener noreferrer" style={styles.link}>{ev.nombre_archivo}</a>
                      <p>{ev.descripcion}</p>
                      <small>Subido el: {new Date(ev.fecha_subida).toLocaleString()}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Aún no se han cargado evidencias para este caso.</p>
              )}
            </div>
          </>
        )}
        {/* NUEVO: Sección de Informe Final (solo si está admitida) */}
        {denuncia.estado === 'admitida' && (
          <div style={styles.card}>
            <h2>Informe Final</h2>
            {informe ? (
              // Si ya existe un informe, lo mostramos
              <div>
                <p><strong>Fecha de Creación:</strong> {new Date(informe.fecha_creacion).toLocaleString()}</p>
                <hr style={styles.hr}/>
                <div style={styles.pre}>{informe.contenido}</div>
              </div>
            ) : (
              // Si no existe, mostramos el formulario para crearlo
              <form onSubmit={handleReportSubmit}>
                <p>Redacte las conclusiones finales de la investigación en este informe. Una vez guardado, no podrá ser modificado.</p>
                <textarea
                  value={informeContenido}
                  onChange={(e) => setInformeContenido(e.target.value)}
                  required
                  placeholder="Escriba aquí el contenido del informe..."
                  style={{...styles.textarea, minHeight: '200px'}}
                />
                <button type="submit" style={styles.button}>Guardar Informe Final</button>
              </form>
            )}
          </div>
        )}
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
    statusBadge: { padding: '0.3rem 0.6rem', borderRadius: '12px', color: 'white', backgroundColor: '#6c757d', textTransform: 'capitalize' as const },
    hr: { border: 'none', borderTop: '1px solid #eee', margin: '1.5rem 0' },
    pre: { backgroundColor: '#f8f9fa', padding: '1rem', borderRadius: '4px', whiteSpace: 'pre-wrap' },
    message: { textAlign: 'center' as const, fontSize: '1.2rem', padding: '4rem' },
    inputGroup: { marginBottom: '1rem' },
    input: { width: '100%', padding: '0.5rem', marginTop: '0.5rem' },
    textarea: { width: '100%', padding: '0.5rem', minHeight: '80px', marginTop: '0.5rem' },
    evidenceList: { listStyle: 'none', padding: 0 },
    evidenceItem: { borderBottom: '1px solid #eee', padding: '1rem 0' },
    link: { color: '#007bff', textDecoration: 'none' }
};