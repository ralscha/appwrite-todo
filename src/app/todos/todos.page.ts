import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  RefresherCustomEvent,
  IonText,
  IonTitle,
  IonToolbar,
  ViewWillEnter
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  create,
  eye,
  eyeOff,
  logOut,
  person,
  refresh,
  trash
} from 'ionicons/icons';
import { AppwriteService } from '../services/appwrite.service';
import { Todo } from '../models/todo.model';
import { ToastService } from '../services/toast.service';

@Component({
  selector: 'app-todos',
  templateUrl: './todos.page.html',
  styleUrl: './todos.page.css',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonFab,
    IonFabButton,
    IonIcon,
    IonList,
    IonLabel,
    IonCheckbox,
    IonButton,
    IonButtons,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonText,
    IonRefresher,
    IonRefresherContent,
    IonItem
  ]
})
export class TodosPage implements ViewWillEnter {
  todos = signal<Todo[]>([]);
  isLoading = signal(false);
  hideCompleted = signal(localStorage.getItem('todos.hideCompleted') === 'true');
  private loadGeneration = 0;
  private readonly appwriteService = inject(AppwriteService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly toastService = inject(ToastService);

  constructor() {
    addIcons({ add, create, trash, logOut, person, refresh, eyeOff, eye });
  }

  ionViewWillEnter() {
    this.loadTodos();
  }

  async loadTodos() {
    const generation = ++this.loadGeneration;
    this.isLoading.set(true);
    try {
      const todos = await this.appwriteService.getTodos(this.hideCompleted());
      if (generation === this.loadGeneration) this.todos.set(todos);
    } finally {
      if (generation === this.loadGeneration) this.isLoading.set(false);
    }
  }

  async toggleHideCompleted() {
    this.hideCompleted.update(v => !v);
    localStorage.setItem('todos.hideCompleted', String(this.hideCompleted()));
    await this.loadTodos();
  }

  async toggleTodo(todo: Todo) {
    const updatedTodo = await this.appwriteService.updateTodo(todo.id, { completed: !todo.completed });
    await this.loadTodos();

    await this.toastService.showToast(
      `Todo ${updatedTodo.completed ? 'completed' : 'reopened'}!`,
      'success',
      updatedTodo.completed ? 6000 : 2000,
      'bottom',
      updatedTodo.completed ? async () => {
        try {
          await this.appwriteService.updateTodo(todo.id, { completed: false });
          await this.loadTodos();
        } catch {
          await this.toastService.showToast('Could not reopen the todo.', 'danger');
        }
      } : undefined
    );
  }

  async deleteTodo(todo: Todo) {
    const alert = await this.alertController.create({
      header: 'Delete Todo',
      message: `Are you sure you want to delete "${todo.title}"?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            await this.appwriteService.deleteTodo(todo.id);
            this.todos.update(todos => todos.filter(t => t.id !== todo.id));
            await this.toastService.showToast('Todo deleted!', 'success');
          }
        }
      ]
    });

    await alert.present();
  }

  editTodo(todo: Todo) {
    this.router.navigate(['/edit-todo', todo.id]);
  }

  createTodo() {
    this.router.navigate(['/edit-todo']);
  }

  async logout() {
    const alert = await this.alertController.create({
      header: 'Logout',
      message: 'Are you sure you want to logout?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Logout',
          handler: async () => {
            try {
              await this.appwriteService.logout();
              await this.router.navigate(['/login']);
            } catch (error) {
              await this.toastService.showToast(
                error instanceof Error ? error.message : 'Could not log out',
                'danger'
              );
            }
          }
        }
      ]
    });

    await alert.present();
  }

  goToProfile() {
    this.router.navigate(['/profile']);
  }

  async doRefresh(event: RefresherCustomEvent) {
    try {
      await this.loadTodos();
    } finally {
      event.target.complete();
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  getDueDateColor(dueDate: string): string {
    if (!dueDate) {
      return '';
    }

    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return 'danger';
    }
    if (diffDays <= 1) {
      return 'warning';
    }
    return 'medium';
  }
}
