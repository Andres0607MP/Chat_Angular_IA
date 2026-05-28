import { inject, Injectable } from '@angular/core';
import { Firestore } from '@angular/fire/firestore';
import {
  Timestamp,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  DocumentData,
  QuerySnapshot,
} from 'firebase/firestore';
import { ConversacionChat, MensajeChat } from '../../models/chat';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class FirebaseService {
  private firestore = inject(Firestore);
  //Llevar y guardar el mensaje en la colección
  async guardarMensaje(mensaje: MensajeChat): Promise<void> {
    try {
      if (!mensaje.usuario) {
        throw new Error('UsuarioId es requerido');
      }
      if (!mensaje.contenido) {
        throw new Error('El contenido es requerido');
      }
      if (!mensaje.tipo) {
        throw new Error('El tipo de mensaje es requerido');
      }

      //constante con el nombre de la colección de firestore
      const coleccionMensaje = collection(this.firestore, 'mensajes');

      //preparamos el mensaje con la conversion de feha (Date) a Timestamp
      const mensajeParaGuardar = {
        usuarioId: mensaje.usuario,
        usuario: mensaje.usuario,
        contenido: mensaje.contenido,
        tipo: mensaje.tipo,
        estado: mensaje.estado || 'enviado',
        fechaEnvio: Timestamp.fromDate(mensaje.fechaEnvio),
      };

      //enviar el documento a la colección mensajes
      const docRef = await addDoc(coleccionMensaje, mensajeParaGuardar);
    } catch (error: any) {
      console.error('Error al guardar el mensaje en Firestore');
      console.error('Detalles: ', {
        message: error.message,
        code: error.code,
        stack: error.stack,
      });
      throw error;
    }
  }

  // filtrar mensajes de un usuario
  obtenerMensajesUsuario(usuarioId: string): Observable<MensajeChat[]> {
    return new Observable((observer) => {
      // crear una consulta a la coleccion de mensajes para verificar que sean de un usuario especifico
      const consulta = query(
        collection(this.firestore, 'mensajes'),
        where('usuarioId', '==', usuarioId)
      );

      //generar un listener en tiempo real
      const unsubscribe = onSnapshot(
        consulta,
        (snapshot: QuerySnapshot<DocumentData>) => {
          //transformamos de Documentos de firestore a nuestro modelo MensajeChat
          const mensajes: MensajeChat[] = snapshot.docs.map((doc) => {
            const dat = doc.data();

            return {
              id: doc.id,
              usuario: dat['usuario'],
              contenido: dat['contenido'],
              tipo: dat['tipo'],
              estado: dat['estado'],
              //Convertir fecha a date
              fechaEnvio: dat['fechaEnvio'].toDate(),
            } as MensajeChat;
          });
          //ordenar la consulta que devuelve
          mensajes.sort((a, b) => a.fechaEnvio.getTime() - b.fechaEnvio.getTime());

          // Emisión de los mensajes en el observable
          observer.next(mensajes);
        },
        (error) => {
          console.error('Error al escuhcar los mensajes ', error);
          observer.error(error);
        }
      );
      //invoca la funcion de limpieza que se ejecuta cuando se cancela la suscripción
      return () => {
        unsubscribe();
      };
    });
  }

  async guardarConversacion(conversacion: ConversacionChat): Promise<void> {
    try {
      const coleccionConversaciones = collection(this.firestore, 'conversaciones');

      //prepara la conversacion, las conversaciones necesarias.
      const conversacionParaGuardar = {
        ...conversacion,
        fechaCreacion: Timestamp.fromDate(conversacion.fechaCreacion),
        ultimaActividad: Timestamp.fromDate(conversacion.ultimaActividad),
        //conversion de la fecha del mensaje
        mensajes: conversacion.mensajes.map((mensaje) => ({
          ...mensaje,
          fechaEnvio: Timestamp.fromDate(mensaje.fechaEnvio),
        })),
      };
      await addDoc(coleccionConversaciones, conversacionParaGuardar);
    } catch (error) {
      console.error('Error al guardar la conversacion', error);
      throw error;
    }
  }
}
