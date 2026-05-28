import { Component, ViewChild, ElementRef, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth';
import { ChatService } from '../../services/chat';
import { MensajeChat } from '../../../models/chat';
import { User } from 'firebase/auth';
import { OnInit, AfterViewChecked, OnDestroy } from '@angular/core';

@Component({
  selector: 'app-chat',
  imports: [FormsModule],
  templateUrl: './chat.html',
  styleUrl: './chat.css',
})
export class Chat implements OnInit, AfterViewChecked, OnDestroy {
  private authService = inject(AuthService);
  private ChatService = inject(ChatService);
  private router = inject(Router);


  
  private debeHacerScroll = true;

  async ngOnInit(): Promise<void> {
    try {
      await this.verificarAutenticacion();
      await this.inicializarChat();
      this.configurarSuscripciones();
    } catch (error) {
      console.error('Error al inicializar el chat funcion ngOnInit', error);
      this.mensajeError = 'Error al inicializar el chat';
    }
  }
  
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  @ViewChild('messageInput') messageInput!: ElementRef;
  
  private ScrollHaciaAbajo(){
    try {
      const container = this.messagesContainer.nativeElement;
      if(container) {
        container.scrollTop = container.scrollHeight;
      }
    } catch (error) {
      console.error('Error al hacer Scroll')
    }
  }

  ngOnDestroy(): void {
    //al cerrar el componente se quitan las suscripciones
    this.suscripciones.forEach(sub => sub.unsubscribe());
  }

  ngAfterViewChecked() {
    if(this.debeHacerScroll) {
      this.ScrollHaciaAbajo();
      this.debeHacerScroll = false;
    }
  }

  usuario: User | null = null;
  mensajes: MensajeChat[] = [];
  mensajeTexto = '';
  enviandoMensaje = false;
  asistenteEscribiendo = false;
  cargandoHistorial = false;
  mensajeError = '';

  private suscripciones : Subscription[] = [];
  
  
  CerrarSesion() {

  }
  trackByMensaje(index: number, mensaje: MensajeChat) {

  }
  
  formatearMensajeAsistente(contenido: string) {
    return contenido
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>');
  }

  private generarMensajesDemo(): MensajeChat[] {
    const ahora = new Date();
    return [
      {
        id: '1',
        contenido: 'Hola ¿Nos ayudas con el lenguaje Angular?',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'usuario',
      },
      {
        id: '2',
        contenido: 'no xddd',
        usuario: '2',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'asistente',
      },
      {
        id: '3',
        contenido: 'Por que tan cashado...',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'usuario',
      },
      {
        id: '4',
        contenido: 'XD',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'asistente',
      },
      {
        id: '5',
        contenido: 'XD',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'usuario',
      },
      {
        id: '6',
        contenido: 'Hola ¿Nos ayudas con el lenguaje Angular?',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'asistente',
      },
      {
        id: '5',
        contenido: 'No me digas eso...pipipi',
        usuario: '1',
        fechaEnvio: new Date(ahora.getTime()),
        estado: 'enviado',
        tipo: 'usuario',
      }
    ]

  }
  private async verificarAutenticacion(): Promise<void> {
    this.usuario = await this.authService.obtenerUsuarioActual();

    if(!this.usuario) {
      //Si el usuario no trae información lo devolvemos al login
      await this.router.navigate(['/auth'])
      throw new Error('Usuario no autenticado');
    }
  }

  private async inicializarChat(): Promise<void> {
    if(!this.usuario){
      return;
    }
    this.cargandoHistorial = true;
    try {
      await this.ChatService.inicializar(this.usuario.uid);
    } catch (error) {
      console.error('Error al inicializar el componente ', error);
      throw error;
    } finally {
      this.cargandoHistorial = false;
    }
  }

  private configurarSuscripciones(): void {
    //Suscribirse a los mensajes del chat
    const susbMensajes = this.ChatService.mensajes$.subscribe( mensajes => {
      this.mensajes = mensajes;
      this.debeHacerScroll = true;
    });


    const susAsistente = this.ChatService.asistenteRespondiendo$.subscribe( respondiendo => {
      this.asistenteEscribiendo = respondiendo;
      if(!respondiendo) {
        this.debeHacerScroll
      }
    });
    this.suscripciones.push(susbMensajes, susAsistente);
  }

  async enviarMensaje(): Promise<void> {
    if(!this.mensajeTexto.trim()){
      return;
    }
    //por si hay errores previos se eliminan
    this.mensajeError = '';
    this.enviandoMensaje = true;

    const texto = this.mensajeTexto.trim();
    this.mensajeTexto = '';

    try {
      //enviamos el mensaje utilizando el servicio de Chat
      await this.ChatService.enviarMensaje(texto);

      this.enfocarInput();
    } catch (error: any) {
      console.error('Error al enviar el mensaje', error);
      this.mensajeError = error.message ||  'Error al enviar el mensaje';

      this.mensajeTexto = texto;
    } finally {
      this.enviandoMensaje = false;
    }
  }

  async cerrarSesion(): Promise<void> {
    try {
      this.ChatService.limpiarChat();
      await this.authService.cerrarSesion();
      await this.router.navigate(['/auth']);
    } catch (error) {
      console.error('No se pudo cerrar la sesión', error);
      this.mensajeError = 'Error al cerrar la sesión';
    }
  }


  manejarTeclaPresionada(event: KeyboardEvent): void {
    // enter sin shift
    if(event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.enviarMensaje();
    }
  }


  enfocarInput(): void {
    setTimeout(() => {
      this.messageInput.nativeElement.focus();
    }, 100)
  }

  formatearHora(fecha: Date): string {
    return fecha.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  manejoErrorImagen(event: any): void {
    event.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMjAiIGZpbGw9IiM2NjdlZWEiLz4KPHN2ZyB4PSI4IiB5PSI4IiB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDEyQzE0LjIwOTEgMTIgMTYgMTAuMjA5MSAxNiA4QzE2IDUuNzkwODYgMTQuMjA5MSA0IDEyIDRDOS43OTA4NiA0IDggNS43OTA4NiA4IDhDOCAxMC4yMDkxIDkuNzkwODYgMTIgMTIgMTJaIiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMTIgMTRDOC42ODYyOSAxNCA2IDE2LjY4NjMgNiAyMEg2VjIySDZIMThINlYyMEM2IDE2LjY4NjMgMTUuMzEzNyAxNCAxMiAxNFoiIGZpbGw9IndoaXRlIi8+Cjwvc3ZnPgo8L3N2Zz4K';
  }

}
