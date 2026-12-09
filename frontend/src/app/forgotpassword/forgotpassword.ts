import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/authservice';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '../services/notifiservice';

@Component({
  imports: [FormsModule],
  selector: 'app-forgotpassword',
  styleUrl: './forgotpassword.css',
  templateUrl: './forgotpassword.html',
})
export class Forgotpassword {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  email: string = '';
  error: string = '';

  onSubmit() {
    this.error = '';

    this.authService.forgotPassword(this.email).subscribe({
      next: (res) => {
        console.log('Password reset email sent successfully:', res);
        this.router.navigate(['/reset-password'], {
          queryParams: { email: this.email },
        });
        this.notify.success('Password reset email sent successfully.', 'Success');
      },
      error: (err) => {
        console.error('Error sending password reset email:', err);
        this.error = 'Email not found or invalid request.';
        this.notify.error('Email not found.', 'Error');
      },
    });
  }
}