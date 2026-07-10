import { PgBoss } from 'pg-boss';
import { shipmentRepository } from '../app.js';

export class ExpirationWorker {
  constructor(databaseUrl) {
    this.boss = new PgBoss(databaseUrl);
  }

  async start() {
    await this.boss.start();
    console.log('📦 [pg-boss] Движок очередей успешно инициализирован в Pizza Production');

    const queueName = 'daily-expiration-cleanup';

    // РЕШЕНИЕ: В pg-boss v10+ нужно обязательно принудительно создать очередь перед планированием расписания!
    await this.boss.createQueue(queueName);

    // 1. Теперь Cron-расписание зарегистрируется без ошибок СУБД
    await this.boss.schedule(queueName, '0 0 * * *');

    // 2. Регистрируем обработчик
    await this.boss.work(queueName, async (job) => {
      console.log(`⏳ [pg-boss] Задача ${job.id} запущена. Накатываем очистку...`);
      
      const allShipments = await shipmentRepository.getAllShipments();
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      let deletedCount = 0;
      for (const shipment of allShipments) {
        if (new Date(shipment.createdAt) < oneWeekAgo) {
          await shipmentRepository.deleteShipment(shipment.id);
          deletedCount++;
        }
      }
      
      console.log(`✅ [pg-boss] Очистка завершена. Удалено записей: ${deletedCount}`);
      return { deletedCount };
    });
  }

  async stop() {
    if (this.boss) await this.boss.stop();
  }
}
