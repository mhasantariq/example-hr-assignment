export type AppConfig = {
  port: number;
  dbPath: string;
};

export const loadConfig = (): AppConfig => ({
  port: Number(process.env.PORT ?? 3000),
  dbPath: process.env.DB_PATH ?? ':memory:',
});
