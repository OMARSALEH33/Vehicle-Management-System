import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/authservice';
import { NotificationService } from '../services/notifiservice';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {

  private readonly router = inject(Router);
  private readonly AuthService = inject(AuthService);
  private readonly notify = inject(NotificationService);

  username = signal('');
  password = signal('');
  showPassword = signal(false);
  submitted = signal(false);
  erroMessage = signal('');

  
  onSubmit(event: Event) {
    event.preventDefault();
    this.submitted.set(true);

    if (this.isFormInvalid()) {
      return;
    }

    const payload = {
      username: this.username(),
      password: this.password(),
    };

    this.AuthService.login(payload).subscribe({
      next: (res) => {
        console.log('Login Success',res);
        this.router.navigate(['/dashboard']);
        this.notify.success('Login successful', 'Success');

      },
      error: (err) => {
        console.error(err);
        this.erroMessage.set('Username and password incorrect');
        this.notify.error('Username and password incorrect', 'Login Failed');
      }
    });
  }
 
  private isFormInvalid(): boolean {
    const isUsernameEmpty = !this.username().trim();
    const isPasswordEmpty = !this.password();

    return isUsernameEmpty || isPasswordEmpty;
  }
}