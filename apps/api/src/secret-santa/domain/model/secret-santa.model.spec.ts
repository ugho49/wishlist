import type { AttendeeId } from '@wishlist/common';

import { uuid } from '@wishlist/common';
import { NotFoundException } from '@znight/http';

import { SecretSantaBuilder } from '../../../../test-utils/builders/secret-santa.builder';
import { SecretSantaUserBuilder } from '../../../../test-utils/builders/secret-santa-user.builder';
import { describe, expect, it } from 'bun:test';

describe('SecretSanta participants', () => {
  const newUser = () => new SecretSantaUserBuilder().withAttendeeId(uuid() as AttendeeId).build();
  const [lea, tom] = [newUser(), newUser()];
  const secretSanta = new SecretSantaBuilder().withUsers([lea, tom]).build();

  it('should add participants to the ones already there', () => {
    const zoe = newUser();

    expect(secretSanta.addUsers([zoe]).users).toEqual([lea, tom, zoe]);
  });

  it('should forget the exclusions of a removed participant', () => {
    const excluding = secretSanta.updateUserExclusions(lea.id, [tom.id]);
    expect(excluding.users[0]?.exclusions).toEqual([tom.id]);

    const [left, ...others] = excluding.removeUser(tom.id).users;

    expect(left).toMatchObject({ id: lea.id, exclusions: [] });
    expect(others).toEqual([]);
  });

  it('should ignore the exclusion of someone who does not take part', () => {
    expect(secretSanta.updateUserExclusions(lea.id, [newUser().id]).users[0]?.exclusions).toEqual([]);
  });

  it('should not find someone who does not take part', () => {
    expect(() => secretSanta.updateUserExclusions(newUser().id, [])).toThrow(NotFoundException);
  });

  it('should reveal the draw of one participant only', () => {
    const drawn = new SecretSantaBuilder()
      .withUsers([lea.assignDraw(tom.id), tom.assignDraw(lea.id)])
      .started()
      .build();

    expect(drawn.revealDrawOf(lea.id).users.map(user => user.hasRevealedDraw())).toEqual([true, false]);
    expect(drawn.closeRevealLinkOf(lea.id).users.map(user => user.revealToken !== undefined)).toEqual([false, true]);
  });

  it('should keep its participants once the draw is made', () => {
    const started = new SecretSantaBuilder().withUsers([lea, tom]).started().build();
    const alreadyStarted = expect.objectContaining({ code: 'SECRET_SANTA_ALREADY_STARTED' });

    expect(() => started.addUsers([newUser()])).toThrow(alreadyStarted);
    expect(() => started.removeUser(lea.id)).toThrow(alreadyStarted);
    expect(() => started.updateUserExclusions(lea.id, [])).toThrow(alreadyStarted);
    expect(() => started.startAndAssignDraw()).toThrow(alreadyStarted);
  });
});
