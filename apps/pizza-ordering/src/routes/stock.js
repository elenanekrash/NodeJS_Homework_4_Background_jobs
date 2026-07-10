import { z } from 'zod';

export async function stockRoutes(fastify, options) {
  const createShipmentSchema = z.object({
    targetWarehouse: z.string().min(1, "Название склада обязательно"),
    ingredients: z.array(
      z.object({
        id: z.string().min(1, "ID ингредиента обязателен"),
        units: z.number().positive("Количество должно быть больше нуля")
      })
   ).min(1, "Массив ингредиентов не может быть пустым")
  });

  fastify.withTypeProvider().post(
    '/stock/shipments',
    { schema: { body: createShipmentSchema } },
    async (request, reply) => {
      const { targetWarehouse, ingredients } = request.body;
      const result = await request.server.shipmentService.registerShipment(targetWarehouse, ingredients);

      return reply.status(200).send({
        status: "success",
        data: {
          processedWarehouse: targetWarehouse,
          shipments: result
        }
      });
    }
  );
}
