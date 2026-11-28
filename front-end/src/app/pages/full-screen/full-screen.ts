import { Component, computed, DOCUMENT, inject, OnDestroy, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Event } from '@app/api/services/event';
import { Season } from '@app/api/services/season';
import { TwitchStream } from '@app/shared/twitch-stream/twitch-stream';
import { EMPTY, map, switchMap, timer } from 'rxjs';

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
  private festivalEvent = toSignal(
    timer(0, 10000).pipe(
      switchMap(() => this.seasonApi.getAllSeasons()),
      map((res) => res.seasons.find((s) => (s.name = 'Festival'))),
      switchMap((res) => {
        if (!res) return EMPTY;
        const festivalEvent = res.events.at(-1);
        if (!festivalEvent?.id) return EMPTY;
        return this.eventApi.getEventByID(festivalEvent.id);
      }),
    ),
  );

  public upNext = computed(() => {
    var event = this.festivalEvent();
    if (!event || !event.sets?.length) return [];

    return event.sets
      .filter((s) => !s.completedAt)
      .sort(
        (a, b) =>
          Math.abs(a.round) - Math.abs(b.round) ||
          Number(b.round > 0) - Number(a.round > 0) ||
          a.id.localeCompare(b.id),
      )
      .map(({ players, ...set }) => {
        var mappedSet = {
          playerOne: null as { name: string; score: number } | null,
          playerTwo: null as { name: string; score: number } | null,
          ...set,
        };

        players?.forEach((player, i) => {
          if (i === 0) {
            mappedSet.playerOne = player;
            return;
          }

          mappedSet.playerTwo = player;
        });

        return mappedSet;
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
