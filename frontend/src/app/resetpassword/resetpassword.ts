import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../services/authservice';
import { NotificationService } from '../services/notifiservice';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './resetpassword.html',
  styleUrls: ['./resetpassword.css'],
})
export class ResetPassword implements OnInit {
  email = '';
  newPassword = '';
  message = '';
  error = '';


  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.email = params['email'] || '';
    });
  }

  onSubmit() {
    this.error = '';
    this.message = '';

    if (!this.email) {
      this.error = 'Email is missing. Please start from Forgot Password.';
      return;
    }

    const resetModel = {
      email: this.email,
      password: this.newPassword,
    };

    this.authService.resetPassword(resetModel).subscribe({
      next: (req) => {
        console.log('Password reset successful', req);
        this.router.navigate(['/login']);
        this.message = 'Password reset successful. You can now log in with your new password.';
        this.notify.success('Password reset successful.');
      },
      error: (err) => {
        console.error('Failed to reset password', err);
        this.error = 'Failed to reset password. Please try again.';
        this.notify.error('Failed to reset password because minimum length requirement is 6 characters.');
      },
    });
  }
}