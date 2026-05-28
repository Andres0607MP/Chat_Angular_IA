import { Injectable } from '@angular/core';
import { MensajeChat } from '../../models/chat';
import { AuthService } from './auth';
import { inject } from '@angular/core';
import { FirebaseApp } from '@angular/fire/app';
import { FirebaseService } from './firebase';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { GeminiService } from './gemini';

@Injectable({
  providedIn: 'root',
})
export class ChatService {

  private geminiService = inject(GeminiService);

  private authService = inject(AuthService);

  private firebaseService = inject(FirebaseService);

  //Mantener la lista de mensajes actualizada mostrando el ultimo mensaje
  private mensajesSubject = new BehaviorSubject<MensajeChat[]>([]);

  public mensajes$ = this.mensajesSubject.asObservable();

  private cargandoHistorial = false; 

  // variables para controlar si el asistente esta esbribiendo
  private asistenteRespondiendo = new BehaviorSubject<boolean>(false);
  public asistenteRespondiendo$ = this.asistenteRespondiendo.asObservable();

  async inicializar(usuario: string): Promise<void> {
    if(this.cargandoHistorial){
      return;
    } 
    this.cargandoHistorial = true;
    try {
      this.firebaseService.obtenerMensajesUsuario(usuario).subscribe({
        next: (mensajes) => {
          this.mensajesSubject.next(mensajes);
          this.cargandoHistorial = false;
        },
        error: (error) => {
          this.cargandoHistorial = false;
          console.error('Error al cargar el historial');

          this.mensajesSubject.next([]);
        }
      })
    } catch (error) {
      console.error('Error al inicializar el chat:', error);
      this.cargandoHistorial = false;
      this.mensajesSubject.next([]); 
    }
  }
  async enviarMensaje(contenido: string): Promise<void> {
    const usuarioActual = this.authService.obtenerUsuarioActual();
    if(!usuarioActual){
      console.error('No hay usuario autenticado');
      throw new Error('Usuario no autenticado');
    }

    // si el mensaje viene vasio
    if (!contenido.trim()){
      return;
    }

    const usuarioMensaje: MensajeChat = {
      usuario: usuarioActual.uid,
      contenido: contenido,
      fechaEnvio: new Date(),
      estado: 'enviado',
      tipo: 'usuario',
    };

    try {
      const mensajeDelUsiario = this.mensajesSubject.value;

      const nuevoMensajeEncontrado = [...mensajeDelUsiario, usuarioMensaje];
      this.mensajesSubject.next(nuevoMensajeEncontrado);
      try {
        await this.firebaseService.guardarMensaje(usuarioMensaje);
        
      } catch (firestoreError) {
        console.error('Error al guardar el mensaje');
      }

      // para mostrar que el asistente esta procesando la solicitud
      this.asistenteRespondiendo.next(true);

      // tener los mensajes actuales
      const mensajesAcutales = this.mensajesSubject.value;

      //Se debe hacer el porceso de conversion de los mensajes a el formato de gemini


      // ayudar a reducir los tokens de gemini
      const historialParaGemini = this.geminiService.convertirHistorialGemini(
        mensajesAcutales.slice(-6)
      );

      const respondiendoAsistente = await firstValueFrom(
        this.geminiService.enviarMensaje(contenido, historialParaGemini)
      );

      //mensaje del asistente lo unico que cambia es el contenido y el tipo
      const mensajeAsistente: MensajeChat = {
        usuario: usuarioActual.uid,
        contenido: respondiendoAsistente,
        fechaEnvio: new Date(),
        estado: 'enviado',
        tipo: 'asistente', 
      };

      const mensajesActualesAsistente = this.mensajesSubject.value;

      const nuevoMensajeEncontradoAsistente = [...mensajesActualesAsistente, mensajeAsistente];
      this.mensajesSubject.next(nuevoMensajeEncontradoAsistente);

      try {
        await this.firebaseService.guardarMensaje(mensajeAsistente);
      } catch (firestoreError) {
        
      }
    } catch (error) {
      console.error('Error porcesando el mensaje', error);
    }finally{
      this.asistenteRespondiendo.next(false);
    }

  }
  //obtener mensajes
  obtenerMensaje(): MensajeChat[] {
    return this.mensajesSubject.value;
  }
  
  //limpiar el chat
  limpiarChat(): void {
    this.mensajesSubject.next([]);
  }
}
