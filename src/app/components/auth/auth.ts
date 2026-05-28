import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth';
import { Router } from '@angular/router';
import { FirebaseService } from '../../services/firebase';
import { Code } from 'firebase/data-connect';
@Component({
  selector: 'app-auth',
  imports: [],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class Auth {
  // inyeccion de dependencias
  private authService = inject(AuthService);
  private router = inject(Router);

  autenticando = false;
  mensajeError = '';

  async iniciarSeccionConGoogle(): Promise<void> {
    //Implementación del servicio
    const usuario = await this.authService.iniciarSesionConGoogle();
    //Simulación de que se autentifico con éxito -- dado que aun no esta el Auth Service
    this.autenticando = true;
    this.mensajeError = '';

    try {
      let usuario = null;
      usuario = await new Promise((resolve) => {
        setTimeout(() => resolve({ nombre: 'Usuario registrado' }), 300);
      });
      if (usuario) {
        //Si el usuario trae algun dato se envia a el chat 
        await this.router.navigate(['/chat']);
      } else {
        this.mensajeError = 'No se pudo verificar la información del usuario.';
        console.log('Error en la verificación de autenticación del usuario.');
      }
    } catch (error: any) {
      console.log('Error en la autentificación', error);
      //validación de posible errores
      if (error.code == 'auth/popup-closed-by-user') {
        this.mensajeError = 'Cerraste la ventana de autenticación.';
        console.error('Cerraste la ventana de autenticación.');
      } else if (error.code == 'auth/popup-blocked') {
        this.mensajeError = 'El navegador bloqueó la ventana emergente.';
        console.error('El navegador bloqueó la ventana emergente.');
      } else if (error.code == 'auth/network-request-failed') {
        this.mensajeError = 'Error de la conexión.';
        console.error('Error de la conexión.');
      }
    } finally {
      this.autenticando = false;
    }
    
  }

  //función para revisar si la autenticación no esta generada+
  ngOnInit(): void{
    this.authService.estaAutenticado$.subscribe( autenticado=>{
      if(autenticado){
      this.router.navigate(['/chat']);
      }
    })
  }
}
