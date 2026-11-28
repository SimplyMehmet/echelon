import { Match, Participant, Stage } from 'brackets-model';

export type BracketData = {
  stages: Stage[];
  matches: Match[];
  matchGames: [];
  participants: Participant[];
  /** Round names from start.gg, keyed by `<group number>-<round number>`. */
  roundNames: Map<string, string>;
  /** IDs of the matches whose set is or was on stream. */
  onStream: Set<number>;
};

/** The parts of brackets-viewer's API used here (its own types pull in SCSS). */
export type BracketsViewer = {
  render(
    data: object,
    config: {
      selector: string;
      clear: boolean;
      customRoundName: (info: { groupType: string; roundNumber: number }) => string | undefined;
    },
  ): Promise<void>;
};
