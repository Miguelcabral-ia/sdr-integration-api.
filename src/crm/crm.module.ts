import { Module } from '@nestjs/common';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { IntegrationsModule } from '../integrations/integrations.module';
import { CrmModule as CrmProvidersModule } from '../providers/crm/crm.module';
import { CrmController } from './crm.controller';

@Module({
  imports: [CrmProvidersModule, IntegrationsModule],
  controllers: [CrmController],
  providers: [IdempotencyInterceptor],
})
export class CrmModule {}
