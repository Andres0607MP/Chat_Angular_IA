import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { catchError, map, Observable, throwError } from 'rxjs';



interface PeticionGemini {
  contents: contentGemini[];
  generationConfig?: {
    maxOutputTokens?: number;
    temperature?: number;
  };
  safetySettings?: SafetySetting[];
}

interface contentGemini {
  role: 'user' | 'model';
  parts: partGemini[] // va a ser una lista de parte de el prompt que se le va a enviar a Gemini
}

interface SafetySetting {
  category: string;
  threshold: string;
}

interface partGemini {
  text: string;
}

interface RespuestaGemini {
  candidates: {
    content: {
      parts: {
        text: string;
      }[];
    };
    finish: string;
  }[];
  useMetadata?: {
    promptTokenCount: number;
    candidateTokenCount: number;
    totalTokenCount: number;
  }
}
@Injectable({
  providedIn: 'root',
})

export class GeminiService {
  private http = inject(HttpClient);

  private apiUrl = environment.gemini.apiUrl;
  private apiKey = environment.gemini.apiKey;

  enviarMensaje(mensaje: string, historialPrevio: contentGemini[]=[]):
    Observable<string> {
    if (!this.apiKey || this.apiKey === "TU_API_KEY_DE_GEMINI") {
      console.error("Error: la api key de Gemini no está configurada")
      return throwError(() => new Error("Api key de Gemini no configurada"))
    }

    // crear la constante de el encabezado - no vamos a enviar la autorizacion por la header
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
    })

    // preparar el contenido de gemini para personalizarlo
    const mensajeSistema: contentGemini = {
      role: 'user',
      parts: [{
        text: "Eres un asistente virtual util y amigable. Responde siempre en español de manera clara y concisa. Eres especialista en ayudar con preguntas generales programación y tecnologia. Manten un tono profecional pero cercano"
      }]
    };

    const respuestaSistema: contentGemini = {
      role: 'model',
      parts: [{
        text: 'Entendido soy tu asistente virtual especializado en tecnologia y programación. Te ayudare de manera clara y profesional en español. ¿En que puedo ayudarte?'
      }]
    };

    const contenido: contentGemini[] = [
      mensajeSistema,
      ...historialPrevio,{
        role: 'user',
        parts: [{text: mensaje}]
      },
    ];

    //configuraciones de seguridad para categorizar en temas tecnologicos
    const configuracionSeguridad: SafetySetting[] = [
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE'
      }
    ];
    

    const peticion: PeticionGemini = {
      contents: contenido,
      generationConfig: {
        maxOutputTokens: 800,
        temperature: 0.7
      },
      safetySettings: configuracionSeguridad
    }

    //url completa y se pasa la apikey como parametro
    const urlCompleta = `${this.apiUrl}?key=${this.apiKey}`;

    //retrun la peticion por medio de Http a Gemini
    return this.http.post<RespuestaGemini>(urlCompleta, peticion, { headers })
    .pipe(
      map(respuesta => {
        //tenga un formato esperado
        if(respuesta.candidates && respuesta.candidates.length > 0 ){
          const candidate = respuesta.candidates[0];

          if(candidate.content && candidate.content.parts && candidate.content.parts.length > 0){
            let contenidoRespuesta = candidate.content.parts[0].text;
            //validar si la respuesta es trucada o erronea por el numero de tokens
            if(candidate.finish === "MAX_TOKENS"){
              contenidoRespuesta += "\n\n[Nota: respuesta trucada por limite de tokens. Has otra solicitud]";
            }
            return contenidoRespuesta;
          }else {
            throw new Error("Erro en la respuesta de Gemini")
          }

        }else {
          throw new Error("La respuestaa de Gemini no tiene el formato Solicitado")
        }
      }),
      catchError(error => {
        console.error("Error al cominicare con Gemini", error);

        let mensajeError = "";
        if(error.status === 401){
          mensajeError = "Peticion invalida a gemini, verifica la configuracion"
        }

         else if(error.status === 403){
          mensajeError = "Clave de Api de gemini invalida o sin permisos"
        }

        else if(error.status === 429){
          mensajeError = "Has excedido el limite de peticiones"
        }
        
        else if(error.status === 500){
          mensajeError = "Error servidor de gemini. Intenta mas tarde"
        }
        
        else if(error.error?.error?.message){
          mensajeError = error.error.error.message
        }
        return throwError(() => new Error(mensajeError))
      })
    );

  }

  convertirHistorialGemini(mensajes: any[]): contentGemini[] {
    const historialPrevio: contentGemini[] = mensajes.map( msg => ({
      role: (msg.tipo === 'usuario') ? 'user' : 'model',
      parts: [{ text: msg.contenido }]
    }));

    //validar que no se muestre demasiado historial
      if(historialPrevio.length > 10){
      const ultimoMensaje = historialPrevio.slice(-10);

      if(ultimoMensaje.length > 0 && ultimoMensaje[0].role === 'model'){
        return ultimoMensaje.slice(1);
      }
      return ultimoMensaje;
    }
    return historialPrevio;

  }

  verificarConfiguracion(): boolean {
    const configuracionValida = !!(this.apiKey && this.apiKey !== "TU_API_KEY_DE_GEMINI" && this.apiUrl); 
    return configuracionValida
  }
}
