'use client';

import React, { useState, useEffect } from 'react';
import { FileUploader } from '@/components/FileUploader';

type ModuleTab = 'books' | 'autores' | 'noticias' | 'eventos' | 'galeria' | 'club_lectura' | 'pedidos' | 'club_inscritos' | 'historias_editorial';

export default function AntigravityAdminPanel() {
  // 1. Estado de Autenticación real respaldado por cookies HttpOnly en Supabase Auth
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // 2. Estado del Panel y Módulos
  const [activeTab, setActiveTab] = useState<ModuleTab>('books');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<any[]>([]);
  const [fetchingRecords, setFetchingRecords] = useState(false);

  // Estado para Edición CRUD Completa (MEJORA 1)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalBookData, setOriginalBookData] = useState<any>(null);

  // Formularios de Creación / Edición
  const [bookForm, setBookForm] = useState({ title: '', slug: '', synopsis: '', subtitle: '', hero_quote: '', cover_url: '' });
  const [editorialStatus, setEditorialStatus] = useState<'draft' | 'writing' | 'published'>('draft');
  const [isPublicSwitch, setIsPublicSwitch] = useState(false);
  const [authorForm, setAuthorForm] = useState({ name: 'Carmen Ibáñez', bio_short: '', bio_long: '', profile_image_url: '', twitter_url: '', instagram_url: '', facebook_url: '' });
  const [newsForm, setNewsForm] = useState({ title: '', slug: '', content: '', image_url: '' });
  const [eventForm, setEventForm] = useState({ title: '', description: '', event_date: '', location: '', registration_url: '', image_url: '' });
  const [galleryWasVideo, setGalleryWasVideo] = useState(false);
  const [galleryForm, setGalleryForm] = useState({ title: '', description: '', image_url: '', category: 'Inspiración', media_type: 'image', video_url: '' });
  const [clubForm, setClubForm] = useState({ name: '', description: '', status: 'active', external_link: '', book_id: '' });
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [orderForm, setOrderForm] = useState({ fulfillment_status: 'nuevo', tracking_code: '' });

  // Verificar sesión existente al cargar el panel
  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/session', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated) {
          setIsAuthenticated(true);
          if (data.user?.email) setLoginEmail(data.user.email);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Inicio de sesión contra servidor (/api/admin/auth/login -> Supabase Auth + cookie HttpOnly)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginError('Por favor, ingresa tu correo y contraseña.');
      return;
    }

    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        setLoginError(data?.error || 'Credenciales de seguridad incorrectas.');
        return;
      }
      setLoginPassword('');
      setIsAuthenticated(true);
      if (data.user?.email) setLoginEmail(data.user.email);
    } catch {
      setLoginError('Error de conexión al verificar credenciales.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // Silencioso al cerrar sesión
    }
    setIsAuthenticated(false);
    setLoginPassword('');
    setRecords([]);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setStatusMessage({ type: 'error', text: 'Ingresa tu contraseña actual para confirmar el cambio.' });
      return;
    }
    if (newPassword.length < 12) {
      setStatusMessage({ type: 'error', text: 'La nueva contraseña debe tener al menos 12 caracteres.' });
      return;
    }
    setUpdatingPassword(true);
    try {
      const res = await fetch('/api/admin/auth/password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'No se pudo cambiar la contraseña.');
      }
      setCurrentPassword('');
      setNewPassword('');
      setShowPasswordModal(false);
      setStatusMessage({ type: 'success', text: 'Contraseña actualizada correctamente en Supabase Auth.' });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'Error al actualizar contraseña.' });
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Cargar registros del módulo activo desde Supabase
  const loadModuleRecords = async (module: ModuleTab) => {
    setFetchingRecords(true);
    try {
      const res = await fetch(`/api/admin/${module}`, {
        credentials: 'same-origin',
      });
      if (res.status === 401 || res.status === 403) {
        setIsAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (data.success) {
        const items = data.data || [];
        setRecords(items);
        // Si estamos en el módulo de Biografía y no hay edición activa, precargar automáticamente el registro de Carmen
        if (module === 'autores' && items.length > 0 && !editingId) {
          const carmenRecord = items[0];
          setEditingId(carmenRecord.id);
          setAuthorForm({
            name: carmenRecord.name || 'Carmen Ibáñez',
            bio_short: carmenRecord.bio_short || '',
            bio_long: carmenRecord.bio_long || '',
            profile_image_url: carmenRecord.profile_image_url || '',
            twitter_url: carmenRecord.twitter_url || '',
            instagram_url: carmenRecord.instagram_url || '',
            facebook_url: carmenRecord.facebook_url || '',
          });
        }
      }
    } catch (err) {
      console.warn(`Error cargando registros de ${module}:`, err);
    } finally {
      setFetchingRecords(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadModuleRecords(activeTab);
    }
  }, [activeTab, isAuthenticated]);

  // Función para Iniciar Edición de un Registro (MEJORA 1)
  const handleStartEdit = (module: ModuleTab, item: any) => {
    setEditingId(item.id);
    setActiveTab(module);
    setStatusMessage(null);

    if (module === 'books') {
      setOriginalBookData(item);
      setBookForm({
        title: item.title || '',
        slug: item.slug || '',
        synopsis: item.synopsis || '',
        subtitle: item.subtitle || '',
        hero_quote: item.hero_quote || '',
        cover_url: item.cover_url || '',
      });
      setEditorialStatus(item.status || 'draft');
      setIsPublicSwitch(item.status === 'published');
    } else if (module === 'noticias') {
      setNewsForm({
        title: item.title || '',
        slug: item.slug || '',
        content: item.content || '',
        image_url: item.image_url || '',
      });
    } else if (module === 'eventos') {
      setEventForm({
        title: item.title || '',
        description: item.description || '',
        event_date: item.event_date ? item.event_date.slice(0, 16) : '',
        location: item.location || '',
        registration_url: item.registration_url || '',
        image_url: item.image_url || '',
      });
    } else if (module === 'galeria') {
      setGalleryForm({
        title: item.title || '',
        description: item.description || '',
        image_url: item.image_url || '',
        category: item.category || 'Inspiración',
        media_type: item.media_type || 'image',
        video_url: item.video_url || '',
      });
      setGalleryWasVideo(item.media_type === 'instagram' || item.media_type === 'youtube');
    } else if (module === 'autores') {
      setAuthorForm({
        name: item.name || '',
        bio_short: item.bio_short || '',
        bio_long: item.bio_long || '',
        profile_image_url: item.profile_image_url || '',
        twitter_url: item.twitter_url || '',
        instagram_url: item.instagram_url || '',
        facebook_url: item.facebook_url || '',
      });
    } else if (module === 'club_lectura') {
      setClubForm({
        name: item.name || '',
        description: item.description || '',
        status: item.status || 'active',
        external_link: item.external_link || '',
        book_id: item.book_id || '',
      });
    } else if (module === 'pedidos') {
      setSelectedOrder(item);
      setOrderForm({
        fulfillment_status: item.fulfillment_status || 'nuevo',
        tracking_code: item.tracking_code || '',
      });
    }

    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  // Payload de Multimedia: las fotos no envían columnas nuevas (compatible antes de la migración 20261207).
  const buildGalleryPayload = () => {
    const isVideo = galleryForm.media_type !== 'image';
    const base: Record<string, unknown> = {
      title: galleryForm.title,
      description: galleryForm.description,
      category: galleryForm.category,
      image_url: galleryForm.image_url || null,
    };
    if (isVideo) {
      base.media_type = galleryForm.media_type;
      base.video_url = galleryForm.video_url;
    } else if (galleryWasVideo) {
      base.media_type = 'image';
      base.video_url = null;
    }
    return base;
  };

  // Cancelar Edición y limpiar formularios
  const handleCancelEdit = () => {
    setEditingId(null);
    setOriginalBookData(null);
    setBookForm({ title: '', slug: '', synopsis: '', subtitle: '', hero_quote: '', cover_url: '' });
    setEditorialStatus('draft');
    setIsPublicSwitch(false);
    setNewsForm({ title: '', slug: '', content: '', image_url: '' });
    setEventForm({ title: '', description: '', event_date: '', location: '', registration_url: '', image_url: '' });
    setGalleryForm({ title: '', description: '', image_url: '', category: 'Inspiración', media_type: 'image', video_url: '' });
    setSelectedOrder(null);
    setOrderForm({ fulfillment_status: 'nuevo', tracking_code: '' });
    setStatusMessage(null);
  };

  // Manejo de envío (Crear o Actualizar registro vía PUT/POST)
  const handleSubmit = async (module: ModuleTab, payload: any) => {
    setLoading(true);
    setStatusMessage(null);

    // En módulo de biografía, si ya existe un registro de Carmen en lista, asegurar que targetEditingId apunte a dicho registro para nunca duplicarlo
    let targetEditingId = editingId;
    if (module === 'autores' && !targetEditingId && records.length > 0) {
      targetEditingId = records[0].id;
    }

    const isEditing = Boolean(targetEditingId);
    const method = isEditing ? 'PUT' : 'POST';
    const bodyData = isEditing ? { ...payload, id: targetEditingId } : payload;

    try {
      const res = await fetch(`/api/admin/${module}`, {
        method,
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bodyData),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al procesar registro');
      }

      const moduleNameDisplay = module === 'autores' ? 'BIOGRAFÍA' : module.toUpperCase();
      setStatusMessage({
        type: 'success',
        text: isEditing
          ? `Registro [${moduleNameDisplay}] actualizado exitosamente en Supabase.`
          : `Registro guardado exitosamente en [${moduleNameDisplay}]. Sincronizado con Supabase.`,
      });

      // Limpiar formulario y modo edición (en autores, se mantiene la edición de Carmen activa)
      if (module !== 'autores') {
        handleCancelEdit();
      }
      // Recargar registros actualizados
      loadModuleRecords(module);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: `Error de validación o base de datos: ${err.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  // Eliminar registro
  const handleDelete = async (module: ModuleTab, id: string) => {
    if (!confirm('¿Estás seguro de eliminar este registro permanentemente de Supabase?')) return;

    try {
      const res = await fetch(`/api/admin/${module}?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ type: 'success', text: 'Registro eliminado con éxito.' });
        if (editingId === id) handleCancelEdit();
        loadModuleRecords(module);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: `Error eliminando: ${err.message}` });
    }
  };

  // Inscritos del Club: dar de baja / reactivar
  const handleToggleInscrito = async (item: any) => {
    const estado = item.estado === 'baja' ? 'activo' : 'baja';
    if (estado === 'baja' && !confirm(`¿Dar de baja a ${item.correo}? Dejará de aparecer en la lista de envío.`)) return;
    try {
      const res = await fetch('/api/admin/club_inscritos', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, estado }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setStatusMessage({ type: 'success', text: estado === 'baja' ? 'Inscrito dado de baja.' : 'Inscrito reactivado.' });
      loadModuleRecords('club_inscritos');
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: `Error: ${err.message}` });
    }
  };

  // Historias de la editorial: marcar como respondida / volver a nueva
  const handleToggleHistoria = async (item: any) => {
    const estado = item.estado === 'respondida' ? 'nueva' : 'respondida';
    try {
      const res = await fetch('/api/admin/historias_editorial', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, estado }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setStatusMessage({ type: 'success', text: estado === 'respondida' ? 'Historia marcada como respondida.' : 'Historia marcada como nueva.' });
      loadModuleRecords('historias_editorial');
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: `Error: ${err.message}` });
    }
  };

  // Descarga una lista en un archivo que abre Excel (CSV con ; y BOM UTF-8)
  const downloadCsv = (nombreArchivo: string, header: string[], rows: unknown[][]) => {
    const cell = (v: unknown) => {
      let t = String(v ?? '');
      if (/^[=+\-@]/.test(t)) t = `'${t}`; // evita fórmulas al abrir en Excel
      return `"${t.replace(/"/g, '""')}"`;
    };
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(cell).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nombreArchivo}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const fechaChile = (iso: string) => new Date(iso).toLocaleString('es-CL', { timeZone: 'America/Santiago' });

  const handleDownloadInscritos = () =>
    downloadCsv(
      'inscritos-club-lectura',
      ['Nombre', 'Correo', 'Libro', 'Estado', 'Fecha de inscripción'],
      records.map((r: any) => [r.nombre, r.correo, r.libro, r.estado === 'baja' ? 'Dado de baja' : 'Activo', fechaChile(r.created_at)])
    );

  const handleDownloadHistorias = () =>
    downloadCsv(
      'historias-editorial',
      ['Nombre', 'Correo', 'Línea editorial', 'Historia', 'Estado', 'Fecha'],
      records.map((r: any) => [
        r.nombre,
        r.correo,
        r.linea || 'Aún no lo sabe',
        r.mensaje,
        r.estado === 'respondida' ? 'Respondida' : 'Nueva',
        fechaChile(r.created_at),
      ])
    );

  const tabs: { id: ModuleTab; label: string; icon: string }[] = [
    { id: 'books', label: 'Libros (Subdominios)', icon: '📖' },
    { id: 'autores', label: 'Biografía', icon: '✍️' },
    { id: 'noticias', label: 'Noticias & Prensa', icon: '📰' },
    { id: 'eventos', label: 'Eventos & Firmas', icon: '🗓️' },
    { id: 'galeria', label: 'Multimedia', icon: '🖼️' },
    { id: 'club_lectura', label: 'Club de Lectura', icon: '👥' },
    { id: 'club_inscritos', label: 'Inscritos del Club', icon: '💌' },
    { id: 'historias_editorial', label: 'Historias recibidas', icon: '🖋️' },
    { id: 'pedidos', label: 'Pedidos', icon: '📦' },
  ];

  const inputStyle = {
    width: '100%',
    padding: '12px 16px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--text-primary)',
    fontSize: '0.95rem',
    marginBottom: '16px',
    outline: 'none',
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: 'var(--text-secondary)',
  };

  // ============================================================================
  // VISTA 1: PANTALLA VISUAL DE LOGIN / INICIO DE SESIÓN CON SEGURIDAD REFORZADA
  // ============================================================================
  if (checkingSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Verificando sesión segura...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div className="glass-panel" style={{ maxWidth: '440px', width: '100%', padding: '40px', textAlign: 'center' }}>
          <div className="gold-badge" style={{ marginBottom: '16px' }}>
            Acceso Privado &middot; Zona Editorial
          </div>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px', fontWeight: 600 }}>
            Carmen Ibáñez CMS
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '28px' }}>
            Portal Administrativo Headless & Supabase Cloud
          </p>

          {loginError && (
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: 'var(--radius-sm)',
                color: '#ef4444',
                fontSize: '0.88rem',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <span>⚠️</span>
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div style={{ textAlign: 'left', marginBottom: '16px' }}>
              <label style={labelStyle}>Correo de Administrador</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="correo@ejemplo.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                style={inputStyle}
              />
            </div>

            <div style={{ textAlign: 'left', marginBottom: '24px' }}>
              <label style={labelStyle}>Contraseña de Acceso</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                style={inputStyle}
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="btn-noir"
              style={{ width: '100%', padding: '14px', fontSize: '0.95rem' }}
            >
              {loggingIn ? 'Verificando acceso...' : 'Ingresar al Panel Privado →'}
            </button>
          </form>

          <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <a href="/" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              ← Regresar al sitio público
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VISTA 2: PANEL COMPLETO DE GESTIÓN Y VISUALIZACIÓN DE LOS 6 MÓDULOS
  // ============================================================================
  return (
    <div style={{ maxWidth: '1200px', margin: '40px auto', padding: '0 24px 80px' }}>
      {/* Header Panel */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
        <div>
          <div className="gold-badge" style={{ marginBottom: '8px' }}>
            Sesión Activa: {loginEmail}
          </div>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 600 }}>Zona Editorial Privada</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Infraestructura Cloud: Supabase Auth &amp; Subdominios
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <a href="/qr/carmenibanez-qr-imprenta.png" download="carmenibanez-qr-imprenta.png" className="btn-noir-outline" style={{ fontSize: '0.85rem' }}>
            ⬇ QR Web
          </a>
          <button
            type="button"
            onClick={() => setShowPasswordModal((prev) => !prev)}
            className="btn-noir-outline"
            style={{ fontSize: '0.85rem' }}
          >
            🔑 Cambiar Clave
          </button>
          <a href="/" target="_blank" rel="noopener noreferrer" className="btn-noir-outline" style={{ fontSize: '0.85rem' }}>
            🌐 Ver Web
          </a>
          <button onClick={handleLogout} className="btn-noir-outline" style={{ fontSize: '0.85rem', color: '#ef4444' }}>
            Cerrar Sesión
          </button>
        </div>
      </div>

      {showPasswordModal && (
        <form
          onSubmit={handlePasswordChange}
          className="glass-panel"
          style={{ padding: '20px 24px', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}
        >
          <div style={{ flex: 1, minWidth: '210px' }}>
            <label style={labelStyle}>Contraseña actual</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Tu contraseña actual..."
              style={{ ...inputStyle, marginBottom: 0 }}
            />
          </div>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <label style={labelStyle}>Nueva contraseña (mínimo 12 caracteres)</label>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Escribe una clave segura nueva..."
              style={{ ...inputStyle, marginBottom: 0 }}
            />
          </div>
          <button type="submit" disabled={updatingPassword} className="btn-noir">
            {updatingPassword ? 'Guardando...' : 'Guardar Nueva Clave'}
          </button>
          <button type="button" onClick={() => setShowPasswordModal(false)} className="btn-noir-outline">
            Cancelar
          </button>
        </form>
      )}

      {/* Alerta de Feedback */}
      {statusMessage && (
        <div
          style={{
            padding: '14px 20px',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '24px',
            backgroundColor: statusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            border: `1px solid ${statusMessage.type === 'success' ? '#10b981' : '#ef4444'}`,
            color: statusMessage.type === 'success' ? '#10b981' : '#ef4444',
            fontSize: '0.95rem',
          }}
        >
          {statusMessage.type === 'success' ? '✓ ' : '⚠️ '} {statusMessage.text}
        </div>
      )}

      {/* Navegación por Tabs (Los 6 Módulos) */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '32px' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              handleCancelEdit();
            }}
            style={{
              padding: '10px 18px',
              borderRadius: 'var(--radius-sm)',
              border: activeTab === tab.id ? '1px solid #121212' : '1px solid var(--border-color)',
              background: activeTab === tab.id ? '#121212' : 'rgba(255, 255, 255, 0.03)',
              color: activeTab === tab.id ? '#FFFFFF' : 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 400px), 1fr))', gap: '32px', alignItems: 'start' }}>
        {/* COLUMNA 1: FORMULARIO DE ENTRADA CON UPLOADER */}
        <div className="glass-panel" style={{ padding: '32px' }}>
          {/* TAB 1: LIBROS */}
          {activeTab === 'books' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const finalStatus = isPublicSwitch ? 'published' : 'draft';

                if (editingId && originalBookData) {
                  // Actualización parcial segura: solo enviar campos modificados para preservar datos existentes intactos
                  const updatePayload: Record<string, any> = { id: editingId };

                  if (bookForm.synopsis !== originalBookData.synopsis) {
                    updatePayload.synopsis = bookForm.synopsis;
                  }
                  if (bookForm.subtitle !== (originalBookData.subtitle || '')) {
                    updatePayload.subtitle = bookForm.subtitle;
                  }
                  if (bookForm.hero_quote !== (originalBookData.hero_quote || '')) {
                    updatePayload.hero_quote = bookForm.hero_quote;
                  }
                  if (bookForm.title !== originalBookData.title) {
                    updatePayload.title = bookForm.title;
                  }
                  if (bookForm.slug !== originalBookData.slug) {
                    updatePayload.slug = bookForm.slug;
                  }
                  if (bookForm.cover_url !== originalBookData.cover_url) {
                    updatePayload.cover_url = bookForm.cover_url;
                  }
                  if (finalStatus !== originalBookData.status) {
                    updatePayload.status = finalStatus;
                  }

                  // Si solo se presiona guardar sin cambios o submit directo en modo edición
                  if (Object.keys(updatePayload).length === 1) {
                    updatePayload.synopsis = bookForm.synopsis;
                    if (bookForm.subtitle) updatePayload.subtitle = bookForm.subtitle;
                    if (bookForm.hero_quote) updatePayload.hero_quote = bookForm.hero_quote;
                  }

                  handleSubmit('books', updatePayload);
                } else {
                  handleSubmit('books', {
                    ...bookForm,
                    status: finalStatus,
                  });
                }
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {editingId ? 'Editar Obra Literaria' : 'Publicar Nueva Obra'}
                </h2>
                {editingId && (
                  <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>
                    Modo Edición
                  </span>
                )}
              </div>
              
              <label style={labelStyle}>Título de la Obra *</label>
              <input
                type="text"
                required
                placeholder="Giselle"
                value={bookForm.title}
                onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                style={inputStyle}
              />
              
              <label style={labelStyle}>Slug para Subdominio *</label>
              <input
                type="text"
                required
                placeholder="giselle (subdominio)"
                value={bookForm.slug}
                onChange={(e) => setBookForm({ ...bookForm, slug: e.target.value.toLowerCase().trim() })}
                style={inputStyle}
              />

              <label style={labelStyle}>Sinopsis *</label>
              <textarea
                rows={3}
                required
                placeholder="Sinopsis literaria de la obra..."
                value={bookForm.synopsis}
                onChange={(e) => setBookForm({ ...bookForm, synopsis: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }}
              />

              <label style={labelStyle}>Bajada del libro (Subtítulo en Hero)</label>
              <input
                type="text"
                placeholder="Una inmersión literaria nocturna en los pasillos de la culpa, el deseo y la búsqueda irrevocable de autonomía."
                value={bookForm.subtitle}
                onChange={(e) => setBookForm({ ...bookForm, subtitle: e.target.value })}
                style={inputStyle}
              />

              <label style={labelStyle}>Frase destacada (Cita en Hero)</label>
              <textarea
                rows={2}
                placeholder="Hay mujeres que nacen dispuestas a aceptar el mundo que les tocó vivir. Giselle no es una de ellas."
                value={bookForm.hero_quote}
                onChange={(e) => setBookForm({ ...bookForm, hero_quote: e.target.value })}
                style={{ ...inputStyle, resize: 'vertical' }}
              />

              {/* COMPONENTE 1: SELECTOR DE ESTATUS EDITORIAL */}
              <label style={labelStyle}>Estatus actual del libro *</label>
              <select
                value={editorialStatus}
                onChange={(e) => {
                  const val = e.target.value as 'draft' | 'writing' | 'published';
                  setEditorialStatus(val);
                  if (val === 'published') {
                    setIsPublicSwitch(true);
                  } else if (val === 'draft' || val === 'writing') {
                    setIsPublicSwitch(false);
                  }
                }}
                style={inputStyle}
              >
                <option value="draft">Borrador (Draft)</option>
                <option value="writing">Escribiendo (Writing)</option>
                <option value="published">Terminado / Listo para publicación</option>
              </select>

              {/* COMPONENTE 2: INTERRUPTOR DE VISIBILIDAD (SWITCH / TOGGLE) */}
              <div
                style={{
                  backgroundColor: isPublicSwitch ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.04)',
                  border: isPublicSwitch ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '16px 18px',
                  marginBottom: '20px',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                  <div style={{ flex: 1 }}>
                    <label
                      style={{
                        ...labelStyle,
                        marginBottom: '4px',
                        cursor: 'pointer',
                        color: 'var(--text-primary)',
                      }}
                      onClick={() => setIsPublicSwitch(!isPublicSwitch)}
                    >
                      ¿Desea publicar esta obra en la web pública ahora mismo?
                    </label>
                    <p
                      style={{
                        fontSize: '0.8rem',
                        color: isPublicSwitch ? '#10b981' : 'var(--text-muted)',
                        margin: 0,
                        fontWeight: 400,
                      }}
                    >
                      {isPublicSwitch
                        ? '● SÍ — Obra pública (visible de inmediato en la sección Biblioteca)'
                        : '○ NO — Obra en borrador privado (oculta de la Home por seguridad)'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPublicSwitch}
                    onClick={() => setIsPublicSwitch(!isPublicSwitch)}
                    style={{
                      width: '52px',
                      height: '28px',
                      borderRadius: '9999px',
                      backgroundColor: isPublicSwitch ? '#121212' : '#D1D5DB',
                      border: isPublicSwitch ? '1px solid #121212' : '1px solid #9CA3AF',
                      position: 'relative',
                      cursor: 'pointer',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                      padding: 0,
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '3px',
                        left: isPublicSwitch ? '27px' : '3px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        backgroundColor: isPublicSwitch ? '#FFFFFF' : '#6B7280',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                        transition: 'left 0.25s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.25s ease',
                      }}
                    />
                  </button>
                </div>
              </div>

              <FileUploader bucket="book-covers" label="Portada del Libro" value={bookForm.cover_url} onUploaded={(url) => setBookForm({ ...bookForm, cover_url: url })} />
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Guardando...' : editingId ? '✓ Actualizar Obra' : 'Guardar Libro'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 2: BIOGRAFÍA */}
          {activeTab === 'autores' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit('autores', authorForm); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>Biografía de Carmen Ibáñez</h2>
                {editingId && <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>Modo Edición</span>}
              </div>

              <label style={labelStyle}>Nombre *</label>
              <input type="text" required value={authorForm.name} onChange={(e) => setAuthorForm({ ...authorForm, name: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Biografía Corta</label>
              <textarea rows={2} value={authorForm.bio_short} onChange={(e) => setAuthorForm({ ...authorForm, bio_short: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              <label style={labelStyle}>Biografía Extendida</label>
              <textarea rows={6} value={authorForm.bio_long} onChange={(e) => setAuthorForm({ ...authorForm, bio_long: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              <FileUploader bucket="autores" label="Foto de Perfil" value={authorForm.profile_image_url} onUploaded={(url) => setAuthorForm({ ...authorForm, profile_image_url: url })} />
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Guardando...' : editingId ? '✓ Guardar Cambios' : 'Actualizar Biografía'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 3: NOTICIAS */}
          {activeTab === 'noticias' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit('noticias', newsForm); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {editingId ? 'Editar Noticia / Prensa' : 'Nueva Noticia'}
                </h2>
                {editingId && <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>Modo Edición</span>}
              </div>

              <label style={labelStyle}>Titular *</label>
              <input type="text" required placeholder="Lanzamiento oficial..." value={newsForm.title} onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Slug *</label>
              <input type="text" required placeholder="lanzamiento-oficial" value={newsForm.slug} onChange={(e) => setNewsForm({ ...newsForm, slug: e.target.value.toLowerCase().trim() })} style={inputStyle} />

              <label style={labelStyle}>Contenido (Rich Text) *</label>
              <textarea rows={4} required value={newsForm.content} onChange={(e) => setNewsForm({ ...newsForm, content: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              <FileUploader bucket="noticias" label="Imagen de Noticia" value={newsForm.image_url} onUploaded={(url) => setNewsForm({ ...newsForm, image_url: url })} />
              
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Publicando...' : editingId ? '✓ Actualizar Noticia' : 'Publicar Noticia'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 4: EVENTOS Y FIRMAS (CON CAMPO DE IMAGEN - MEJORA 2) */}
          {activeTab === 'eventos' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit('eventos', eventForm); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {editingId ? 'Editar Evento / Firma' : 'Agendar Evento'}
                </h2>
                {editingId && <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>Modo Edición</span>}
              </div>

              <label style={labelStyle}>Título del Evento *</label>
              <input type="text" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Fecha y Hora *</label>
              <input type="datetime-local" required value={eventForm.event_date} onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Ubicación *</label>
              <input type="text" required placeholder="Librería / Centro Cultural, Santiago" value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Descripción *</label>
              <textarea rows={3} required value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              {/* MEJORA 2: CAMPO DE IMAGEN EN EVENTOS */}
              <FileUploader
                bucket="galeria"
                label="Foto o Afiche de la Librería / Evento"
                value={eventForm.image_url}
                onUploaded={(url) => setEventForm({ ...eventForm, image_url: url })}
              />

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Guardando...' : editingId ? '✓ Actualizar Evento' : 'Guardar Evento'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 5: GALERÍA */}
          {activeTab === 'galeria' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit('galeria', buildGalleryPayload()); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {editingId ? 'Editar elemento de Multimedia' : 'Añadir a Multimedia (foto o video)'}
                </h2>
                {editingId && <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>Modo Edición</span>}
              </div>

              <label style={labelStyle}>Título *</label>
              <input type="text" required value={galleryForm.title} onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Tipo de medio *</label>
              <select
                value={galleryForm.media_type}
                onChange={(e) => setGalleryForm({ ...galleryForm, media_type: e.target.value })}
                style={inputStyle}
              >
                <option value="image">Foto</option>
                <option value="instagram">Video de Instagram (reel o publicación)</option>
                <option value="youtube">Video de YouTube</option>
              </select>

              <label style={labelStyle}>Categoría interna *</label>
              <select value={galleryForm.category} onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })} style={inputStyle}>
                <option value="Inspiración">Inspiración</option>
                <option value="Fanart">Fanart</option>
                <option value="Eventos">Eventos</option>
              </select>

              <label style={labelStyle}>Descripción</label>
              <textarea rows={2} value={galleryForm.description} onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              {galleryForm.media_type !== 'image' && (
                <>
                  <label style={labelStyle}>
                    {galleryForm.media_type === 'instagram'
                      ? 'URL del video de Instagram * (https://www.instagram.com/reel/…/)'
                      : 'URL del video de YouTube * (youtube.com/watch?v=…, youtu.be/… o /shorts/…)'}
                  </label>
                  <input
                    type="url"
                    required
                    inputMode="url"
                    value={galleryForm.video_url}
                    onChange={(e) => setGalleryForm({ ...galleryForm, video_url: e.target.value })}
                    placeholder={galleryForm.media_type === 'instagram' ? 'https://www.instagram.com/reel/XXXXXXXXXXX/' : 'https://www.youtube.com/watch?v=XXXXXXXXXXX'}
                    style={inputStyle}
                  />
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '-4px 0 10px' }}>
                    Los parámetros de rastreo (por ejemplo ?hvrq=…) se eliminan automáticamente al guardar.
                  </p>
                </>
              )}

              <FileUploader
                bucket="galeria"
                label={galleryForm.media_type === 'image' ? 'Archivo de Imagen *' : 'Miniatura (opcional)'}
                value={galleryForm.image_url}
                onUploaded={(url) => setGalleryForm({ ...galleryForm, image_url: url })}
              />

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading || (galleryForm.media_type === 'image' ? !galleryForm.image_url : !galleryForm.video_url)} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Guardando...' : editingId ? '✓ Actualizar elemento' : 'Añadir a Multimedia'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 6: CLUB DE LECTURA */}
          {activeTab === 'club_lectura' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSubmit('club_lectura', clubForm); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '1.4rem' }}>
                  {editingId ? 'Editar Club de Lectura' : 'Nuevo Club de Lectura'}
                </h2>
                {editingId && <span className="luxury-badge" style={{ fontSize: '0.72rem' }}>Modo Edición</span>}
              </div>

              <label style={labelStyle}>Nombre del Club *</label>
              <input type="text" required value={clubForm.name} onChange={(e) => setClubForm({ ...clubForm, name: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>Descripción *</label>
              <textarea rows={3} required value={clubForm.description} onChange={(e) => setClubForm({ ...clubForm, description: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />

              <label style={labelStyle}>Enlace Externo (Discord / Zoom)</label>
              <input type="url" placeholder="https://..." value={clubForm.external_link} onChange={(e) => setClubForm({ ...clubForm, external_link: e.target.value })} style={inputStyle} />

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                  {loading ? 'Guardando...' : editingId ? '✓ Actualizar Club' : 'Crear Club'}
                </button>
                {editingId && (
                  <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          )}

          {/* TAB 7: PEDIDOS Y DESPACHOS */}
          {activeTab === 'pedidos' && (
            <div>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '12px' }}>Gestión de Pedidos y Despacho</h2>
              {!selectedOrder ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6 }}>
                  Haz clic en <strong>Gestionar</strong> en cualquiera de los pedidos de la lista derecha para ver la dirección completa, dedicatoria y actualizar el estado del envío.
                </p>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit('pedidos', {
                      fulfillment_status: orderForm.fulfillment_status,
                      tracking_code: orderForm.tracking_code || null,
                    });
                  }}
                >
                  <div style={{ padding: '14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)', marginBottom: '16px', fontSize: '0.88rem', lineHeight: 1.6 }}>
                    <div style={{ fontWeight: 700, marginBottom: '6px' }}>
                      Orden {selectedOrder.order_number} · {selectedOrder.book_title} × {selectedOrder.quantity} (${Number(selectedOrder.total_clp).toLocaleString('es-CL')} CLP)
                    </div>
                    <div><strong>Comprador:</strong> {selectedOrder.buyer_name} {selectedOrder.buyer_surname} ({selectedOrder.buyer_rut})</div>
                    <div><strong>Contacto:</strong> {selectedOrder.buyer_email} · {selectedOrder.buyer_phone}</div>
                    <div>
                      <strong>
                        {selectedOrder.shipping_courier === 'retiro'
                          ? 'RETIRO EN OFICINA (sin costo) — coordinar con el comprador:'
                          : `Despacho (${selectedOrder.shipping_courier === 'starken' ? 'Starken' : 'Chilexpress'} · Por pagar):`}
                      </strong>{' '}
                      {selectedOrder.shipping_address}{selectedOrder.shipping_apartment ? `, ${selectedOrder.shipping_apartment}` : ''}, {selectedOrder.shipping_commune}, {selectedOrder.shipping_region}
                    </div>
                    {selectedOrder.shipping_notes && <div><strong>Notas entrega:</strong> {selectedOrder.shipping_notes}</div>}
                    {selectedOrder.dedication_note && <div><strong>Dedicatoria:</strong> <em>“{selectedOrder.dedication_note}”</em></div>}
                    <div><strong>Pago ({selectedOrder.payment_provider}):</strong> {selectedOrder.payment_status}{selectedOrder.getnet_authorization ? ` · Aut. ${selectedOrder.getnet_authorization}` : ''}</div>
                  </div>

                  <label style={labelStyle}>Estado del despacho</label>
                  <select
                    value={orderForm.fulfillment_status}
                    onChange={(e) => setOrderForm({ ...orderForm, fulfillment_status: e.target.value })}
                    style={inputStyle}
                  >
                    <option value="nuevo">Nuevo (por preparar)</option>
                    <option value="preparando">Preparando paquete</option>
                    <option value="despachado">{selectedOrder?.shipping_courier === 'retiro' ? 'Listo para retirar' : 'Despachado en courier'}</option>
                    <option value="entregado">Entregado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>

                  <label style={labelStyle}>Código de seguimiento Starken / Chilexpress (opcional)</label>
                  <input
                    type="text"
                    maxLength={100}
                    placeholder="Ej: 1234567890"
                    value={orderForm.tracking_code}
                    onChange={(e) => setOrderForm({ ...orderForm, tracking_code: e.target.value })}
                    style={inputStyle}
                  />

                  {orderForm.fulfillment_status === 'despachado' && (
                    <p style={{ fontSize: '0.8rem', lineHeight: 1.55, color: '#7A5218', background: '#FBF3E4', border: '1px solid #E2C694', padding: '10px 12px', margin: '4px 0 0' }}>
                      {selectedOrder?.shipping_courier === 'retiro'
                        ? 'Al guardar como «Listo para retirar», el comprador recibirá automáticamente un correo avisando que su libro lo espera en la oficina de Las Condes. No necesitas código de seguimiento.'
                        : 'Al guardar como «Despachado», el comprador recibirá automáticamente un correo avisando que su libro va en camino, con este código de seguimiento. Escribe el código antes de guardar.'}
                    </p>
                  )}

                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <button type="submit" disabled={loading} className="btn-noir" style={{ flex: 1 }}>
                      {loading ? 'Guardando...' : '✓ Guardar Estado de Despacho'}
                    </button>
                    <button type="button" onClick={handleCancelEdit} className="btn-noir-outline" style={{ padding: '12px 18px' }}>
                      Cerrar
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'historias_editorial' && (
            <div>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '12px' }}>Historias recibidas</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '20px' }}>
                Personas que escribieron en «Cuéntanos tu historia». Cada mensaje te llega también por correo. Esta lista es privada: solo se ve aquí, con tu sesión iniciada.
              </p>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <div style={{ flex: 1, padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 600 }}>{records.filter((r: any) => r.estado === 'nueva').length}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Por responder</div>
                </div>
                <div style={{ flex: 1, padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 600 }}>{records.filter((r: any) => r.estado === 'respondida').length}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Respondidas</div>
                </div>
              </div>
              <button type="button" onClick={handleDownloadHistorias} disabled={records.length === 0} className="btn-noir" style={{ width: '100%' }}>
                ⬇ Descargar lista (Excel)
              </button>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.6, color: '#7A5218', background: '#FBF3E4', border: '1px solid #E2C694', padding: '10px 12px', marginTop: '16px' }}>
                Cuando le contestes a alguien, pulsa «Marcar respondida» para saber quién falta.
              </p>
            </div>
          )}

          {activeTab === 'club_inscritos' && (
            <div>
              <h2 style={{ fontSize: '1.4rem', marginBottom: '12px' }}>Inscritos del Club de Lectura</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '20px' }}>
                Personas que se inscribieron desde la página para recibir novedades. Esta lista es privada: solo se ve aquí, con tu sesión iniciada.
              </p>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <div style={{ flex: 1, padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 600 }}>{records.filter((r: any) => r.estado !== 'baja').length}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Activos</div>
                </div>
                <div style={{ flex: 1, padding: '16px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 600 }}>{records.filter((r: any) => r.estado === 'baja').length}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Dados de baja</div>
                </div>
              </div>
              <button type="button" onClick={handleDownloadInscritos} disabled={records.length === 0} className="btn-noir" style={{ width: '100%' }}>
                ⬇ Descargar lista (Excel)
              </button>
              <p style={{ fontSize: '0.8rem', lineHeight: 1.6, color: '#7A5218', background: '#FBF3E4', border: '1px solid #E2C694', padding: '10px 12px', marginTop: '16px' }}>
                Si alguien responde «BAJA» a un correo, búscalo en la lista y pulsa «Dar de baja». Al enviar novedades, usa solo los activos y ponlos en copia oculta (CCO) para no mostrar los correos entre sí.
              </p>
            </div>
          )}
        </div>

        {/* COLUMNA 2: VISUALIZACIÓN DE REGISTROS EN TIEMPO REAL CON BOTÓN EDITAR (MEJORA 1) */}
        <div className="glass-panel" style={{ padding: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.3rem' }}>Registros Almacenados en Supabase</h3>
            <button onClick={() => loadModuleRecords(activeTab)} className="btn-noir-outline" style={{ padding: '6px 14px', fontSize: '0.8rem' }}>
              🔄 Refrescar
            </button>
          </div>

          {fetchingRecords ? (
            <p style={{ color: '#121212', fontWeight: 500 }}>Cargando registros de Supabase...</p>
          ) : records.length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', backgroundColor: 'rgba(255, 255, 255, 0.02)', borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)' }}>
              {activeTab === 'historias_editorial'
                ? 'Aún no llegan historias. Aparecerán aquí cuando alguien escriba desde la página.'
                : 'No hay registros creados aún en este módulo. Usa el formulario de la izquierda para ingresar el primero.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '650px', overflowY: 'auto' }}>
              {records.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: editingId === item.id ? 'rgba(18, 18, 18, 0.06)' : 'rgba(255, 255, 255, 0.03)',
                    border: editingId === item.id ? '2px solid #121212' : '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flex: '1 1 200px', minWidth: 0 }}>
                    {(item.cover_url || item.image_url || item.profile_image_url) && (
                      <img
                        src={item.cover_url || item.image_url || item.profile_image_url}
                        alt="Miniatura"
                        style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ fontSize: '1rem', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {activeTab === 'pedidos'
                          ? `${item.order_number} · ${item.buyer_name} ${item.buyer_surname}`
                          : item.title || item.name || item.nombre}
                      </h4>
                      {activeTab === 'club_inscritos' && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          <span style={{ display: 'block' }}>{item.correo}</span>
                          <span>
                            {new Date(item.created_at).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' })} · {item.libro}
                          </span>
                          <span style={{ marginLeft: '8px', fontWeight: 600, color: item.estado === 'baja' ? '#ef4444' : '#10b981' }}>
                            {item.estado === 'baja' ? 'Dado de baja' : 'Activo'}
                          </span>
                        </div>
                      )}
                      {activeTab === 'historias_editorial' && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          <a href={`mailto:${item.correo}?subject=${encodeURIComponent('Tu historia · Carmen Ibáñez Editorial')}`} style={{ textDecoration: 'underline', overflowWrap: 'anywhere' }}>
                            {item.correo}
                          </a>
                          <span style={{ display: 'block' }}>
                            {new Date(item.created_at).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' })} · {item.linea || 'Aún no sabe la línea'}
                            <span style={{ marginLeft: '8px', whiteSpace: 'nowrap', fontWeight: 600, color: item.estado === 'respondida' ? '#10b981' : '#f59e0b' }}>
                              {item.estado === 'respondida' ? 'Respondida' : 'Por responder'}
                            </span>
                          </span>
                          <details style={{ marginTop: '6px' }}>
                            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Leer la historia</summary>
                            <p style={{ margin: '8px 0 0', fontSize: '0.88rem', lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.mensaje}</p>
                          </details>
                        </div>
                      )}
                      {activeTab === 'galeria' && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {item.media_type === 'instagram' ? 'Video · Instagram' : item.media_type === 'youtube' ? 'Video · YouTube' : 'Foto'}
                        </div>
                      )}
                      {activeTab === 'pedidos' && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                          <span>
                            {item.book_title} × {item.quantity} · <strong>${Number(item.total_clp || 0).toLocaleString('es-CL')} CLP</strong>
                          </span>
                          <span style={{ display: 'block' }}>
                            {item.shipping_courier === 'retiro'
                              ? 'Retiro en oficina · Las Condes'
                              : `${item.shipping_courier === 'starken' ? 'Starken' : 'Chilexpress'} · ${item.shipping_commune}, ${item.shipping_region}`}
                          </span>
                          <span style={{
                            display: 'inline-block',
                            marginTop: '4px',
                            fontWeight: 600,
                            color: item.payment_status === 'approved' ? '#10b981' : item.payment_status === 'rejected' ? '#ef4444' : '#f59e0b',
                          }}>
                            Pago: {item.payment_status === 'approved' ? 'Pagado' : item.payment_status === 'rejected' ? 'Rechazado' : item.payment_status === 'awaiting_gateway' ? 'Esperando pasarela' : item.payment_status}
                          </span>
                          <span style={{ marginLeft: '8px', color: 'var(--text-muted)' }}>
                            · Despacho: {item.fulfillment_status}
                            {item.tracking_code ? ` (${item.tracking_code})` : ''}
                          </span>
                        </div>
                      )}
                      {item.slug && <span style={{ fontSize: '0.75rem', color: '#121212', fontWeight: 600 }}>Subdominio: {item.slug}</span>}
                      {item.category && <span className="luxury-badge" style={{ fontSize: '0.65rem', marginLeft: '6px' }}>{item.category}</span>}
                      {item.status && <span style={{ fontSize: '0.75rem', color: item.status === 'published' ? '#10b981' : '#f59e0b', marginLeft: '8px' }}>• {item.status}</span>}
                      {item.event_date && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>{new Date(item.event_date).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' })}</span>}
                    </div>
                  </div>

                  {/* BOTONES DE ACCIÓN: MODIFICAR / EDITAR */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
                    {activeTab === 'historias_editorial' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleHistoria(item)}
                        className="btn-noir-outline"
                        style={{ padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600, borderRadius: '4px', cursor: 'pointer' }}
                      >
                        {item.estado === 'respondida' ? 'Volver a nueva' : 'Marcar respondida'}
                      </button>
                    ) : activeTab === 'club_inscritos' ? (
                      <button
                        type="button"
                        onClick={() => handleToggleInscrito(item)}
                        className="btn-noir-outline"
                        style={{ padding: '6px 14px', fontSize: '0.8rem', fontWeight: 600, borderRadius: '4px', cursor: 'pointer' }}
                      >
                        {item.estado === 'baja' ? 'Reactivar' : 'Dar de baja'}
                      </button>
                    ) : (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(activeTab, item)}
                      className="btn-noir-outline"
                      style={{
                        padding: '6px 14px',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        borderRadius: '4px',
                        cursor: 'pointer',
                      }}
                    >
                      {activeTab === 'autores' ? 'Modificar' : activeTab === 'pedidos' ? 'Gestionar' : '✎ Editar'}
                    </button>
                    )}
                    {activeTab !== 'autores' && activeTab !== 'pedidos' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(activeTab, item.id)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          padding: '6px 10px',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.78rem',
                        }}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
