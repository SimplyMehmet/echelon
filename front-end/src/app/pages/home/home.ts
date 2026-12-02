import { Component } from '@angular/core';
import { LeaderboardsBanner } from '@app/shared/leaderboards-banner/leaderboards-banner';

@Component({
  imports: [LeaderboardsBanner],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home {}
