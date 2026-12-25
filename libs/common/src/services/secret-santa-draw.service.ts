export type SecretSantaUser = { id: string; exclusions: string[] };
export type SecretSantaAssign = { userId: string; drawUserId: string };

export class SecretSantaDrawError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SecretSantaDrawError';
  }
}

const NOT_ENOUGH_USERS = "Pas assez d'utilisateurs pour tirer au sort.";
const TOO_MANY_EXCLUSIONS =
  "Avec ces exclusions, quelqu'un n'aurait personne à qui offrir : retirez-en une pour lancer le tirage.";

/**
 * Draws who gives to whom. The order is random, but the answer is exact: when a draw exists for these exclusions it is
 * found, and `isDrawPossible` gives the same answer every time.
 */
export class SecretSantaDrawService {
  constructor(private readonly users: SecretSantaUser[]) {}

  public assignSecretSantas(): SecretSantaAssign[] {
    if (this.users.length < 2) {
      throw new SecretSantaDrawError(NOT_ENOUGH_USERS);
    }

    const candidatesByGiver = new Map(
      this.users.map(user => {
        const excludedIds = new Set([user.id, ...user.exclusions]);
        return [user.id, shuffle(this.users.map(u => u.id).filter(id => !excludedIds.has(id)))];
      }),
    );
    const giverByReceiver = new Map<string, string>();

    for (const { id } of shuffle(this.users)) {
      if (!assignReceiver({ giverId: id, candidatesByGiver, giverByReceiver, triedIds: new Set() })) {
        throw new SecretSantaDrawError(TOO_MANY_EXCLUSIONS);
      }
    }

    return [...giverByReceiver].map(([drawUserId, userId]) => ({ userId, drawUserId }));
  }

  public isDrawPossible(): { isPossible: boolean; reason?: string } {
    try {
      this.assignSecretSantas();
      return { isPossible: true };
    } catch (error) {
      let reason = 'Une erreur est survenue';
      if (error instanceof SecretSantaDrawError) reason = error.message;
      return { isPossible: false, reason };
    }
  }
}

/**
 * Finds someone for this giver, moving the givers already served to another person when needed (augmenting path of a
 * bipartite matching). Fails only when no draw exists.
 */
function assignReceiver(params: {
  giverId: string;
  candidatesByGiver: Map<string, string[]>;
  giverByReceiver: Map<string, string>;
  triedIds: Set<string>;
}): boolean {
  const { giverId, candidatesByGiver, giverByReceiver, triedIds } = params;
  const candidates = candidatesByGiver.get(giverId) ?? [];

  const freeId = candidates.find(id => !giverByReceiver.has(id));
  if (freeId !== undefined) {
    giverByReceiver.set(freeId, giverId);
    return true;
  }

  for (const receiverId of candidates) {
    if (triedIds.has(receiverId)) continue;
    triedIds.add(receiverId);

    const currentGiverId = giverByReceiver.get(receiverId);
    if (currentGiverId === undefined || assignReceiver({ ...params, giverId: currentGiverId })) {
      giverByReceiver.set(receiverId, giverId);
      return true;
    }
  }

  return false;
}

/** Fisher-Yates, on a copy. */
function shuffle<T>(values: readonly T[]): T[] {
  const shuffled = [...values];
  for (let last = shuffled.length - 1; last > 0; last--) {
    const picked = Math.floor(Math.random() * (last + 1));
    [shuffled[last], shuffled[picked]] = [shuffled[picked] as T, shuffled[last] as T];
  }
  return shuffled;
}
