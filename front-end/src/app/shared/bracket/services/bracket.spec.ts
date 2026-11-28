import { TestBed } from '@angular/core/testing';
import { Bracket } from './bracket';

describe('Bracket', () => {
  let service: Bracket;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Bracket);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
