import { z, type ZodObject, type ZodType } from 'zod';

function withoutDefault(field: ZodType): ZodType {
  if (field instanceof z.ZodDefault || field instanceof z.ZodPrefault) return withoutDefault(field.unwrap() as ZodType);
  if (field instanceof z.ZodOptional) return withoutDefault(field.unwrap() as ZodType).optional();
  if (field instanceof z.ZodNullable) return withoutDefault(field.unwrap() as ZodType).nullable();
  return field;
}

/**
 * Kısmi güncelleme şeması. Zod 4'te `.partial()`, gönderilmeyen alanı varsayılan değerle doldurur ve kayıttaki
 * değeri ezer. Burada varsayılanlar kaldırılır; yalnız gönderilen alanlar sonuçta yer alır.
 */
export function patchOf<T extends ZodObject>(schema: T): ReturnType<T['partial']> {
  const shape = Object.fromEntries(Object.entries(schema.shape).map(([key, field]) => [key, withoutDefault(field as ZodType)]));
  return schema.extend(shape).partial() as ReturnType<T['partial']>;
}
