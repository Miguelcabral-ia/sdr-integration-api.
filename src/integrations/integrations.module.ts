import { Module } from '@nestjs/common';
import { CredentialsCipherService } from './credentials-cipher.service';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';

@Module({
  controllers: [IntegrationsController],
  providers: [IntegrationsService, CredentialsCipherService],
  exports: [IntegrationsService],
})
export class IntegrationsModule {}
