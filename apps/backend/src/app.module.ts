import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { MongoModule } from './mongo/mongo.module';
import { PostsModule } from './posts/posts.module';
import { MediaModule } from './media/media.module';
import { ReactionsModule } from './reactions/reactions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '../../.env.local'],
      validate: validateEnv,
    }),
    MongoModule,
    HealthModule,
    AuthModule,
    PostsModule,
    MediaModule,
    ReactionsModule,
  ],
})
export class AppModule {}
