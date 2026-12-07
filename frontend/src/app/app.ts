import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'sio-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
