import { ExpirationWorker } from './workers/expirationWorker.js';
import Fastify from 'fastify';
import 'dotenv/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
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

app.setErrorHandler((error, request, reply) => {
  console.error('⚠️ Произошла ошибка:', error);

  if (error.code === 'FST_ERR_VALIDATION' || error instanceof ZodError) {
    return reply.status(400).send({
      status: 'fail',
      message: 'Ошибка валидации',
      errors: error.validation || error.errors,
    });
  }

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

export const expirationWorker = new ExpirationWorker(process.env.DATABASE_URL);

// Универсальный запуск сервера и воркеров pg-boss для Windows окружения
if (process.argv && (process.argv.some(arg => arg.endsWith('app.js')) || process.argv === import.meta.filename)) {
  const start = async () => {
    try {
      // 1. Запускаем фоновые задачи pg-boss из лабораторной работы
      await expirationWorker.start();
      
      // 2. Поднимаем слушатель веб-сервера Fastify
      await app.listen({ port: 3000, host: '0.0.0.0' });
      console.log('📦 [Advanced] Сервер и воркеры pg-boss успешно запущены на порту 3000');
    } catch (err) {
      console.error('💥 Ошибка при старте сервера/воркера:', err);
      process.exit(1);
    }
  };
  start();
}

