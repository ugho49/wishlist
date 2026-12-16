import type { UserRepository } from '../../../user/domain/repository/user.repository';

import { OnEvent } from '@znight/events';
import { getLogger } from '@znight/observability';

import { FrontendRoutesService } from '../../../core/frontend-routes/frontend-routes.service';
import { MailTemplate } from '../../../core/mail/mail.type';
import { Notifier } from '../../../notification/application/notifier';
import { NotificationType } from '../../../notification/domain/notification-type.enum';
import { UserAddedAsCoOwnerToWishlistEvent } from '../../domain/event/user-added-as-co-owner-to-wishlist.event';

export class UserAddedAsCoOwnerToWishlistHandler {
  private readonly logger = getLogger(UserAddedAsCoOwnerToWishlistHandler.name);

  constructor(
    private readonly notifier: Notifier,
    private readonly userRepository: UserRepository,
    private readonly frontendRoutes: FrontendRoutesService,
  ) {}

  @OnEvent({ detached: true })
  async handle(params: UserAddedAsCoOwnerToWishlistEvent) {
    const { wishlist, coOwner } = params;
    this.logger.info('User added as co-owner to wishlist event received', { wishlistId: wishlist.id });

    const owner = await this.userRepository.findByIdOrFail(wishlist.ownerId);
    const invitedBy = `${owner.firstName} ${owner.lastName}`;
    const wishlistUrl = this.frontendRoutes.routes.wishlist.byId(wishlist.id);

    try {
      this.logger.info('Notifying co-owner...', { wishlistId: wishlist.id });
      await this.notifier.notify({
        type: NotificationType.ADDED_AS_CO_OWNER,
        recipient: { email: coOwner.email, userId: coOwner.id },
        mail: {
          subject: "Vous avez été ajouté comme co-gestionnaire d'une liste",
          template: MailTemplate.ADDED_TO_WISHLIST_AS_CO_OWNER,
          context: { wishlistTitle: wishlist.title, wishlistUrl, invitedBy },
        },
        push: {
          title: 'Nouvelle liste à gérer',
          body: `${invitedBy} vous a ajouté comme co-gestionnaire de « ${wishlist.title} ».`,
          url: wishlistUrl,
          tag: `co-owner-${wishlist.id}`,
        },
      });
    } catch (error) {
      this.logger.error('Fail to notify co-owner', { error: error });
    }
  }
}
