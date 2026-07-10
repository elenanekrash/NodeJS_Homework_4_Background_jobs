import { pizzaReadySchema } from '@pizza/api-contracts';
import { ProductionClient } from '../clients/productionClient.js';

// Инициализируем клиент, указывая порт сервиса производства
const productionClient = new ProductionClient('http://localhost:3000');

export async function orderRoutes(fastify, options) {
  // Эндпоинт отметки готовности по контракту
  fastify.withTypeProvider().post(
    '/orders/ready',
    { schema: { body: pizzaReadySchema } },
    async (req, reply) => {
      const { pizzaType, amount } = req.body;
      return reply.status(200).send({
        status: "success",
        message: `Пицца ${pizzaType} в количестве ${amount} шт. готова.`
      });
    }
  );

  // Эндпоинт создания заказа с вызовом через ProductionClient
  fastify.post('/orders/create', async (req, reply) => {
    const ingredientRequest = {
      warehouse: 'Main-Warehouse',
      requiredIngredients: [{ id: 'ing-001', units: 75 }]
    };

    try {
      const productionResponse = await productionClient.checkIngredientsAvailability(ingredientRequest);
      return reply.status(201).send({
        status: "success",
        message: "Заказ успешно создан, ингредиенты проверены по контракту",
        production: productionResponse
      });
    } catch (err) {
      return reply.status(400).send({
        status: "error",
        message: "Ошибка межсервисного контракта: " + err.message
      });
    }
  });
}
