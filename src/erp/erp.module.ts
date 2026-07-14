import { Module } from '@nestjs/common';
import { IdempotencyInterceptor } from '../common/interceptors/idempotency.interceptor';
import { IntegrationsModule } from '../integrations/integrations.module';
import { ErpModule as ErpProvidersModule } from '../providers/erp/erp.module';
import { ErpController } from './erp.controller';

@Module({
  imports: [ErpProvidersModule, IntegrationsModule],
  controllers: [ErpController],
  providers: [IdempotencyInterceptor],
})
export class ErpModule {}
