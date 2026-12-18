import { ValidationPipe, type INestApplication } from '@nestjs/common'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'

/** Everything the app needs besides its modules. The tests use it too, so they run the real setup. */
export function configure(app: INestApplication) {
  app.setGlobalPrefix('api')
  app.use(helmet(), cookieParser())
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
  app.enableShutdownHooks()
  return app
}
