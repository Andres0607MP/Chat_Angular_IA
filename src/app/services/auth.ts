import { Injectable, inject } from '@angular/core';
import { FirebaseApp } from '@angular/fire/app';
import { Auth, user, User} from '@angular/fire/auth';
import { Usuario } from '../../models/usuario';
import { GoogleAuthProvider } from 'firebase/auth';
import { signInWithPopup, signOut } from 'firebase/auth';
import { map } from 'rxjs/operators';


@Injectable({
  providedIn: 'root',
})
export class AuthService {
  
  private auth = inject(Auth)

  usuario$ = user(this.auth)

  estaAutenticado$ = this.usuario$.pipe(
    map((usuario) => !!usuario)
  )


  //inicio de sesion con google
  async iniciarSesionConGoogle(): Promise<Usuario | null> {
    try {
      const proveedor = new GoogleAuthProvider();

      proveedor.addScope('email');
      proveedor.addScope('profile');

      const resultado = await signInWithPopup(this.auth, proveedor);
      const usuarioFirebase = resultado.user;

      if (usuarioFirebase) {
        const usuario: Usuario = {
          uid: usuarioFirebase.uid,
          email: usuarioFirebase.email || '',
          nombre: usuarioFirebase.displayName || 'Usuario sin nombre',
          fotoUrl: usuarioFirebase.photoURL || undefined,
          fechaCreacion: new Date(),
          ultimaCOneaccion: new Date(),
        }
        return usuario;
      }
      return null;
    } catch (error) {
      console.error('Error durante la autenticación.');
      throw error;
    }
  }
  
  // obtener el usuario Actual Autenticado
  obtenerUsuarioActual(): User | null {
    return this.auth.currentUser;
  }

  // cerrar la sesión función asincrona
  async cerrarSesion(): Promise<void> {
    try {
      await signOut(this.auth);
    } catch (error) {
      console.error('Error cerrando la sesión:');
      throw error;
    }
  }

  // obtener id usuario Autenticado
  obtenerUidUsuario(): string | null {
    const usuario = this.obtenerUsuarioActual();
    return usuario ? usuario.uid : null;
  }
}