export interface MensajeChat {
    id?: string,
    fechaEnvio: Date,
    contenido: string,
    usuario: string,
    tipo: 'usuario' | 'asistente',
    estado?: 'enviado' | 'evinando' | 'error' | 'temporal' | 'recibido',
}

export interface ConversacionChat {
    id?: string,
    usuarioId: string,
    mensajes: MensajeChat[],
    fechaCreacion: Date,
    ultimaActividad: Date,
    titulo: string
}