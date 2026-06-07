import { createZodDto } from 'nestjs-zod';
import { HomepageResponseSchema } from '@fatnet/shared-schemas';

export class HomepageResponseDto extends createZodDto(HomepageResponseSchema) {}
