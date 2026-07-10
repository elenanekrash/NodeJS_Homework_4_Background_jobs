// Импортируем через фигурные скобки
import { PgBoss } from 'pg-boss';

export class StaleOrderWorker {
  constructor(databaseUrl) {
    this.boss = new PgBoss(databaseUrl);
    this.queueName = 'order-stale-check';
  }

  async init() {
    await this.boss.start();
    // Подстраховка для новой версии pg-boss
    await this.boss.createQueue(this.queueName);
    
    await this.boss.work(this.queueName, async (job) => {
      const { orderId, initialStatus } = job.data;
      console.log(`⏳ [pg-boss Worker] Анализ отложенной задачи для заказа ${orderId}...`);
      
      if (initialStatus === 'received') {
        console.log(`⚠️ [pg-boss] Заказ ${orderId} признан устаревшим (STALE)!`);
        return { status: 'marked_stale' };
      }
      return { status: 'processed_on_time' };
    });
  }

  async sendDelayedCheck(orderId, currentStatus) {
    const delaySeconds = 2 * 60 * 60; 
    const jobId = await this.boss.send(this.queueName, 
      { orderId, initialStatus: currentStatus }, 
      { startAfter: delaySeconds }
    );
    
    console.log(`📦 [pg-boss] Задача на проверку заказа ${orderId} отправлена в БД. ID задачи: ${jobId}`);
    return jobId;
  }
}
