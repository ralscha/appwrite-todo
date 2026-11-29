import { inject, Service } from '@angular/core';
import { ToastController } from '@ionic/angular';

@Service()
export class ToastService {
  private readonly toastController = inject(ToastController);

  async showToast(
    message: string,
    color: 'success' | 'danger' | 'warning' | 'medium' = 'medium',
    duration = 3000,
    position: 'top' | 'bottom' | 'middle' = 'top',
    undo?: () => Promise<void>
  ) {
    const toast = await this.toastController.create({
      message,
      duration,
      color,
      position,
      buttons: undo ? [{ text: 'Undo', handler: () => { void undo(); } }] : []
    });
    await toast.present();
  }
}
