export async function healthRoutes(fastify, options) {
  fastify.get('/health', async (request, reply) => {
    return { status: 'OK', service: 'pizza-ordering' };
  });
}
