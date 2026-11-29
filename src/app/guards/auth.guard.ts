import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppwriteService } from '../services/appwrite.service';

export const authGuard: CanActivateFn = async () => {
  const appwriteService = inject(AppwriteService);
  const router = inject(Router);

  await appwriteService.authReady;

  return appwriteService.isLoggedIn() || router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = async () => {
  const appwriteService = inject(AppwriteService);
  const router = inject(Router);

  await appwriteService.authReady;

  return !appwriteService.isLoggedIn() || router.createUrlTree(['/todos']);
};
