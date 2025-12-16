import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavigationComponent } from './components/navigation/navigation.component';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavigationComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private authService = inject(AuthService);

  async ngOnInit() {
    // Sign in anonymously when the app starts
    if (!this.authService.isAuthenticated()) {
      try {
        await this.authService.signInAnonymously();
        console.log('App initialized with anonymous authentication');
      } catch (error) {
        console.error('Failed to authenticate:', error);
      }
    }
  }
}
