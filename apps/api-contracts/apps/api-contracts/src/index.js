import { z } from 'zod';

export const pizzaReadySchema = z.object({
  pizzaType: z.string().min(1, "Тип пиццы обязателен"),
  amount: z.number().positive("Количество должно быть больше нуля")
});

export const checkIngredientsSchema = z.object({
  warehouse: z.string().min(1, "Имя склада обязательно"),
  requiredIngredients: z.array(
    z.object({
      id: z.string().min(1, "ID ингредиента обязателен"),
      units: z.number().positive("Количество должно быть больше нуля")
    })
  ).min(1, "Должен быть указан хотя бы один ингредиент")
});
