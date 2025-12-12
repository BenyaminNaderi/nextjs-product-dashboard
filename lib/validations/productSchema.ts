import { z } from "zod";
export const productSchema = z.object({
  name: z.string().min(3, { error: "اسم محصول باید حداقل ۳ کاراکتر باشد." }),

  price: z.number().min(1, { error: "قیمت نمی‌تواند کمتر از ۱ باشد." }),

  description: z
    .string()
    .min(5, { message: "توضیحات باید حداقل ۵ کاراکتر باشد." }),
});
