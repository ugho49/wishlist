import { PushService, pushServiceOf } from './push-service.enum';
import { describe, expect, it } from 'bun:test';

describe('pushServiceOf', () => {
  it.each([
    ['https://web.push.apple.com/QGuQyavXutnMPyNe0V9TGz9WkSSWwEvrXuXHHaHmv1rlOLHuM', PushService.APPLE],
    ['https://fcm.googleapis.com/fcm/send/dQw4w9WgXcQ:APA91bH', PushService.GOOGLE],
    ['https://fcm.googleapis.com/wp/dQw4w9WgXcQ', PushService.GOOGLE],
    ['https://android.googleapis.com/gcm/send/dQw4w9WgXcQ', PushService.GOOGLE],
    ['https://updates.push.services.mozilla.com/wpush/v2/gAAAAABk', PushService.MOZILLA],
    ['https://wns2-par02p.notify.windows.com/w/?token=BQYAAAB', PushService.MICROSOFT],
    ['https://push.example.com/subscription/1', PushService.OTHER],
  ])('should read the push service of %s', (endpoint, service) => {
    expect(pushServiceOf(endpoint)).toBe(service);
  });

  it('should not take a host that only ends like a push service for it', () => {
    expect(pushServiceOf('https://evilpush.apple.com.example.org/1')).toBe(PushService.OTHER);
    expect(pushServiceOf('https://notpush.apple.com/1')).toBe(PushService.OTHER);
  });

  it('should answer OTHER for an endpoint that is not a URL', () => {
    expect(pushServiceOf('not a url')).toBe(PushService.OTHER);
  });
});
