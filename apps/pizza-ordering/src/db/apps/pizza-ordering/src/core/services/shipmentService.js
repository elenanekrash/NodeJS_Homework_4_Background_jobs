export class ShipmentService {
  constructor(repository, db) {
    this.repository = repository;
    this.db = db;
  }

  async registerShipment(targetWarehouse, ingredients) {
    console.log(`[Ordering Service] Регистрация поставки на склад ${targetWarehouse}`);
    return await this.repository.createShipment(targetWarehouse, ingredients);
  }
}
