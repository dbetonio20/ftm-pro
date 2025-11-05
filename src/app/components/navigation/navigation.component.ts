import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-navigation',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <span class="text-white text-2xl font-bold">🕊️ First Touch Ministry</span>
          </div>
          <div class="flex items-center space-x-4">
            <a
              routerLink="/guest"
              routerLinkActive="bg-white bg-opacity-20"
              class="text-white px-4 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition-colors"
            >
              Guest View
            </a>
            <a
              routerLink="/admin"
              routerLinkActive="bg-white bg-opacity-20"
              class="text-white px-4 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition-colors"
            >
              Admin Dashboard
            </a>
          </div>
        </div>
      </div>
    </nav>
  `,
  styles: []
})
export class NavigationComponent {}
