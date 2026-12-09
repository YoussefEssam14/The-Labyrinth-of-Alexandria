import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-game',
  styleUrl: './game.css',
  templateUrl: './game.html',
})
export class Game implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly gameId = signal<string | null>(null);

  ngOnInit(): void {
    this.gameId.set(this.route.snapshot.queryParamMap.get('id'));
  }
}
