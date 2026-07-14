import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(helmet());

  // CORS_ORIGIN vazio/ausente = mesma origem apenas (padrão seguro).
  // "*" libera qualquer origem (ok para teste, não recomendado em produção).
  // Uma lista separada por vírgula restringe às origens do agente SDR/painel do cliente.
  const corsOrigin = config.get<string>('CORS_ORIGIN', '');
  if (corsOrigin) {
    app.enableCors({ origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((o) => o.trim()) });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SDR Integration API')
    .setDescription(
      'Middleware entre o agente SDR e os sistemas (CRM/ERP) dos clientes. Arquitetura baseada em Providers plugáveis.',
    )
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header' }, 'x-api-key')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.get<number>('PORT', 3000);
  await app.listen(port);
}

bootstrap();
