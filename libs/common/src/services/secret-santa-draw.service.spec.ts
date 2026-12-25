import type { SecretSantaUser } from './secret-santa-draw.service';

import { SecretSantaDrawService } from './secret-santa-draw.service';
import { describe, expect, it } from 'bun:test';

const TOO_MANY_EXCLUSIONS = /quelqu'un n'aurait personne à qui offrir/;

describe('SecretSantaDrawService', () => {
  it('should throw error if not enough attendees', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [getUserEntity('1', [])];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When Then
    expect(() => drawService.assignSecretSantas()).toThrowError("Pas assez d'utilisateurs pour tirer au sort.");
  });

  it('should assign secret Santas for 2 attendees without exceptions', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [getUserEntity('1', []), getUserEntity('2', [])];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When
    const assignedUsers = drawService.assignSecretSantas();

    // Then
    expect(assignedUsers).toIncludeAllMembers([
      { userId: '1', drawUserId: '2' },
      { userId: '2', drawUserId: '1' },
    ]);
  });

  it('should throw error when secret Santas for 2 attendees with exceptions', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [getUserEntity('1', ['2']), getUserEntity('2', [])];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When Then
    expect(() => drawService.assignSecretSantas()).toThrowError(TOO_MANY_EXCLUSIONS);
  });

  it('should assign secret Santas for 3 attendees with only 1 exception', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [
      getUserEntity('1', []),
      getUserEntity('2', []),
      getUserEntity('3', ['1']),
    ];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When
    const assignedUsers = drawService.assignSecretSantas();

    // Then
    expect(assignedUsers).toIncludeAllMembers([
      { userId: '1', drawUserId: '3' },
      { userId: '2', drawUserId: '1' },
      { userId: '3', drawUserId: '2' },
    ]);
  });

  it('should throw error if 2 attendee have the same uniq draw', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [
      getUserEntity('1', []),
      getUserEntity('2', ['1']),
      getUserEntity('3', ['1']),
    ];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When Then
    expect(() => drawService.assignSecretSantas()).toThrowError(TOO_MANY_EXCLUSIONS);
  });

  it('should throw error if 3 attendee have the same uniq draw', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [
      getUserEntity('1', []),
      getUserEntity('2', ['1']),
      getUserEntity('3', ['1']),
      getUserEntity('4', ['1']),
    ];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When Then
    expect(() => drawService.assignSecretSantas()).toThrowError(TOO_MANY_EXCLUSIONS);
  });

  it('should assign secret Santas for 4 attendees', () => {
    // Given
    const secretSantaUsers: SecretSantaUser[] = [
      getUserEntity('1', []),
      getUserEntity('2', []),
      getUserEntity('3', []),
      getUserEntity('4', []),
    ];
    const drawService = new SecretSantaDrawService(secretSantaUsers);

    // When
    const assignedUsers = drawService.assignSecretSantas();

    expect(assignedUsers).toBeArrayOfSize(4);
  });

  // Each family excludes its own members. A draw exists as long as no family outnumbers all the others together.
  it.each([
    ['4 + 3 + 1', [4, 3, 1]],
    ['4 + 2 + 2', [4, 2, 2]],
    ['5 + 3 + 2', [5, 3, 2]],
    ['2 + 1 + 1 + 1', [2, 1, 1, 1]],
  ])('should always find a draw for families of %s', (_, sizes) => {
    const users = getFamilies(sizes);

    for (let run = 0; run < 200; run++) {
      const assignedUsers = new SecretSantaDrawService(users).assignSecretSantas();

      expect(new Set(assignedUsers.map(a => a.userId)).size).toBe(users.length);
      expect(new Set(assignedUsers.map(a => a.drawUserId)).size).toBe(users.length);
      for (const { userId, drawUserId } of assignedUsers) {
        expect(drawUserId).not.toBe(userId);
        expect(users.find(u => u.id === userId)?.exclusions).not.toContain(drawUserId);
      }
    }
  });

  it('should refuse a family that outnumbers all the others together', () => {
    const drawService = new SecretSantaDrawService(getFamilies([3, 2]));

    expect(drawService.isDrawPossible()).toEqual({
      isPossible: false,
      reason: expect.stringMatching(TOO_MANY_EXCLUSIONS),
    });
  });

  it('should not always give the same draw', () => {
    const users = getFamilies([1, 1, 1, 1, 1]);
    const receiversOfFirst = new Set<string | undefined>();

    for (let run = 0; run < 200; run++) {
      const assignedUsers = new SecretSantaDrawService(users).assignSecretSantas();
      receiversOfFirst.add(assignedUsers.find(a => a.userId === users[0]?.id)?.drawUserId);
    }

    expect(receiversOfFirst.size).toBe(4);
  });
});

function getUserEntity(id: string, exclusions: string[]): SecretSantaUser {
  return { id, exclusions };
}

/** One user per member, who cannot draw the members of their own family. */
function getFamilies(sizes: number[]): SecretSantaUser[] {
  return sizes.flatMap((size, family) => {
    const ids = Array.from({ length: size }, (_, member) => `${family}-${member}`);
    return ids.map(id => getUserEntity(id, ids));
  });
}
