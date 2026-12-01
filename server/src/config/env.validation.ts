import Joi from "joi";

export const envValidationSchema = Joi.object({
  JWT_ACCESS_SECRET: Joi.string().min(32).required(),

  JWT_REFRESH_SECRET: Joi.string().min(32).required(),

  DATABASE_URL: Joi.string()
    .uri({ scheme: ["postgresql", "postgres"] })
    .required(),

  DATABASE_USERNAME: Joi.string().min(1).optional(),

  DATABASE_USER_PASSWORD: Joi.string().min(1).optional(),

  DATABASE_HOST: Joi.string().hostname().optional(),

  DATABASE_PORT: Joi.number().integer().min(1).max(65535).optional(),

  DATABASE_NAME: Joi.string().min(1).optional(),
});
