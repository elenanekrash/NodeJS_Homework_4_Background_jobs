import { pizzaReadySchema } from '@pizza/api-contracts';
import { ProductionClient } from '../clients/productionClient.js';
import { StaleOrderWorker } from '../workers/staleOrderWorker.js';

const productionClient = new ProductionClient('http://localhost:3000');

// Подключаем воркер к той же строке подключения, что и первый сервис
const databaseUrl = 'postgres://postgres:твой_пароль@localhost:5432/pizza_advanced_db';
const staleOrderWorker = new StaleOrderWorker(databaseUrl);
await staleOrderWorker.init(); // Асинхронный запуск pg-boss

export async function orderRoutes(fastify, options) {
  fastify.withTypeProvider().post(
    '/orders/ready',
    { schema: { body: pizzaReadySchema } },
    async (req, reply) => {
      const { pizzaType, amount } = req.body;
      return reply.status(200).send({ status: "success", message: `Готово` });
    }
  );

  fastify.post('/orders/create', async (req, reply) => {
    const ingredientRequest = {
      warehouse: 'Main-Warehouse',
      requiredIngredients: [{ id: 'ing-001', units: 75 }]
    };

    try {
      const productionResponse = await productionClient.checkIngredientsAvailability(ingredientRequest);
      
      const mockOrderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
      
      // ИСПОЛНЯЕМ ТЗ: Планируем отложенную на 2 часа задачу через реальный pg-boss в БД!
      await staleOrderWorker.sendDelayedCheck(mockOrderId, 'received');

      return reply.status(201).send({
        status: "success",
        message: "Заказ создан, фоновая задача pg-boss успешно запланирована в PostgreSQL",
        orderId: mockOrderId,
        production: productionResponse
      });
    } catch (err) {
      return reply.status(400).send({ status: "error", message: err.message });
    }
  });
}
