import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module.js'
import { configure } from './configure.js'

const app = configure(await NestFactory.create(AppModule))
await app.listen(Number(process.env.API_PORT ?? 3000))
