import { inject, Injectable } from "@angular/core";
import { CanActivate, Router } from "@angular/router";
import { AuthService } from "../services/auth";
import { map, Observable, tap } from "rxjs";


@Injectable({
    providedIn: 'root'
})

export class authGuard implements CanActivate {
  private authService = inject(AuthService);
  private router = inject(Router);

  canActivate(): Observable<boolean>{
    return this.authService.estaAutenticado$.pipe(
      tap(estaAutenticado => {
        if(!estaAutenticado){
          console.log("Acesso denegado");
          this.router.navigate(['/auth']);
        }else{
          console.log("Acesso permitido, Usuario autenticado");
        }
      }),
      map(estaAutenticado => estaAutenticado)
    );
  }
}