import { request } from 'undici';
import { checkIngredientsSchema } from '@pizza/api-contracts';

export class ProductionClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }

  async checkIngredientsAvailability(payload) {
    // Валидируем данные контрактом прямо перед отправкой по сети
    const validatedData = checkIngredientsSchema.parse(payload);

    const response = await request(`${this.baseUrl}/stock/check-availability`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validatedData)
    });

    if (response.statusCode !== 200) {
      throw new Error('Второй сервис отклонил запрос ингредиентов');
    }

    return await response.body.json();
  }
}
