import { type ICurrentUser, type UpdateUserPictureHttpResponse } from '@wishlist/common';
import { Controller, Post, UploadedFile } from '@znight/http';
import { ApiTags } from '@znight/openapi';

import { Authenticated } from '../../../auth/infrastructure/decorators/public.metadata';
import { CurrentUser } from '../../../auth/infrastructure/decorators/user.decorator';
import { ImageResizer, MAX_IMAGE_SIZE } from '../../../core/bucket/image-resizer';
import { UpdateUserPictureUseCase } from '../../application/command/update-user-picture.use-case';

@ApiTags('User')
@Controller('/user')
@Authenticated()
export class UserController {
  constructor(
    private readonly updateUserPictureUseCase: UpdateUserPictureUseCase,
    private readonly imageResizer: ImageResizer,
  ) {}

  @Post('/upload-picture')
  async uploadPicture(
    @CurrentUser() currentUser: ICurrentUser,
    @UploadedFile('file', { maxSize: MAX_IMAGE_SIZE }) file: File,
  ): Promise<UpdateUserPictureHttpResponse> {
    const resized = await this.imageResizer.resize(file, { width: 500, height: 500 });
    const result = await this.updateUserPictureUseCase.execute({
      currentUser,
      userId: currentUser.id,
      file: resized,
    });
    return { picture_url: result.pictureUrl };
  }
}
