import { Component, computed, DOCUMENT, inject, OnDestroy, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Event } from '@app/api/services/event';
import { Season } from '@app/api/services/season';
import { TwitchStream } from '@app/shared/twitch-stream/twitch-stream';
import { EMPTY, map, switchMap, timer, shareReplay } from 'rxjs';

@Component({
  imports: [TwitchStream],
  selector: 'app-full-screen',
  styleUrl: './full-screen.css',
  templateUrl: './full-screen.html',
})
export class FullScreen implements OnInit, OnDestroy {
  private seasonApi = inject(Season);
  private eventApi = inject(Event);
  private doc = inject(DOCUMENT);

  // Fetch seasons only once.
  private allSeasons$ = this.seasonApi
    .getAllSeasons()
    .pipe(shareReplay({ bufferSize: 1, refCount: false }));

  private allSeasons = toSignal(this.allSeasons$, {
    initialValue: undefined,
  });

  // Poll the filtered event every 10 seconds.
  private festivalEvent = toSignal(
    this.allSeasons$.pipe(
      map((res) => {
        const season = res.seasons.find((s) => s.name === 'Festival');
        return season?.events.at(-1)?.id;
      }),
      switchMap((eventId) => {
        if (!eventId) return EMPTY;
        return timer(0, 10000).pipe(switchMap(() => this.eventApi.getEventByID(eventId)));
      }),
    ),
  );

  public upNext = computed(() => {
    const seasons = this.allSeasons();
    if (!seasons) return [];

    const event = this.festivalEvent();
    if (!event?.sets?.length) return [];

    const grandFinalCompleted = event.sets.some((s) => s.name === 'Grand Final' && s.completedAt);
    let sets = event.sets;

    if (!grandFinalCompleted) {
      sets = sets.filter((s) => !s.name.toLowerCase().includes('reset'));
    }

    const maxNegativeRound = Math.max(...sets.filter((s) => s.round < 0).map((s) => s.round));
    const subtractToMakeSingleBracket = maxNegativeRound + 1;

    return sets
      .filter((s) => !s.completedAt)
      .map(({ players, ...set }) => {
        const mappedSet = {
          playerOne: null as { name: string; score: number } | null,
          playerTwo: null as { name: string; score: number } | null,
          ...set,
        };

        if (set.round < 0) {
          mappedSet.round = Math.abs(set.round - subtractToMakeSingleBracket);
        }

        players?.forEach((player, i) => {
          if (i === 0) {
            mappedSet.playerOne = player;
            return;
          }

          mappedSet.playerTwo = player;
        });

        return mappedSet;
      })
      .sort((a, b) => {
        const roundDiff = Math.abs(a.round) - Math.abs(b.round);
        if (roundDiff !== 0) {
          return roundDiff;
        }

        const aPlayers = Number(!!a.playerOne) + Number(!!a.playerTwo);
        const bPlayers = Number(!!b.playerOne) + Number(!!b.playerTwo);

        if (aPlayers !== bPlayers) {
          return bPlayers - aPlayers;
        }

        return a.id.localeCompare(b.id);
      })

      .slice(0, 11);
  });

  ngOnInit(): void {
    this.doc.body.style.overflow = 'hidden';
  }

  ngOnDestroy(): void {
    this.doc.body.style.overflow = 'initial';
  }
}
