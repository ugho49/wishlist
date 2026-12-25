import { Injectable } from '@znight/core';
import { getLogger } from '@znight/observability';

import { APP_TIME_ZONE } from '../../core/common/calendar-day';
import { QueueProcessorBase } from '../../core/queue/queue.type';
import { QueueName } from '../../core/queue/queues.definitions';
import { SendDailyNewsUseCase } from '../application/command/send-daily-news.use-case';
import { NEWS_SENDING_HOUR } from '../domain/news-schedule';

@Injectable()
export class DailyNewsProcessor extends QueueProcessorBase {
  readonly queueName = QueueName.DAILY_NEWS;

  private readonly logger = getLogger(DailyNewsProcessor.name);

  constructor(private readonly sendDailyNewsUseCase: SendDailyNewsUseCase) {
    super({ concurrency: 1, repeat: { pattern: `0 ${NEWS_SENDING_HOUR} * * *`, tz: APP_TIME_ZONE } });
  }

  async process(): Promise<void> {
    this.logger.info('Processing daily news job ...');
    await this.sendDailyNewsUseCase.execute();
  }
}
