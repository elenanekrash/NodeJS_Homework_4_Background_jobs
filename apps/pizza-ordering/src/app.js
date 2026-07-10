import Fastify from 'fastify';
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
// Импортируем только то, что реально существует в 3-й версии библиотеки
import { serializerCompiler, validatorCompiler, ResponseSerializationError } from 'fastify-type-provider-zod';
import { ZodError } from 'zod';

export const app = Fastify({ logger: false });

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/pizza_db';
const queryClient = postgres(connectionString, { max: 1 });
export const db = drizzle(queryClient);

import { ShipmentRepository } from './db/repository.js';
import { ShipmentService } from './core/services/shipmentService.js';

export const shipmentRepository = new ShipmentRepository(db);
export const shipmentService = new ShipmentService(shipmentRepository, db);

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

// Глобальный обработчик ошибок
app.setErrorHandler((error, request, reply) => {
  console.error('⚠️ Произошла ошибка:', error);

  if (error.code === 'FST_ERR_VALIDATION' || error instanceof ZodError) {
    return reply.status(400).send({
      status: 'fail',
      message: 'Ошибка валидации',
      errors: error.validation || error.errors,
    });
  }

  // Проверка ошибки ответа сервера для новой версии библиотеки
  if (error instanceof ResponseSerializationError) {
    return reply.status(500).send({
      status: 'error',
      message: 'Ошибка валидации ответа сервера',
      errors: error.cause?.errors || error.message,
    });
  }

  return reply.status(500).send({
    status: 'error',
    message: error.message || 'Внутренняя ошибка сервера',
  });
});

app.decorate('shipmentService', shipmentService);

import { healthRoutes } from './routes/health.js';
import { stockRoutes } from './routes/stock.js';

app.register(healthRoutes);
app.register(stockRoutes);

// Заменяем строгое сравнение путей Windows на проверку запуска напрямую
if (process.argv[1] && (process.argv[1].endsWith('app.js') || process.argv[1] === import.meta.filename)) {
  const start = async () => {
    try {
      await app.listen({ port: 3001, host: '0.0.0.0' });
      console.log('🚀 [Ordering] Сервер успешно запущен на порту 3001');
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  };
  start();
}

