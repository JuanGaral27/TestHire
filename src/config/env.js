module.exports = {
  port: Number(process.env.PORT) || 3000,
  pageSize: Number(process.env.PAGE_SIZE) || 10,
  maxPageSize: Number(process.env.MAX_PAGE_SIZE) || 50,
  expiringDays: Number(process.env.EXPIRING_DAYS) || 7,
  logLevel: process.env.LOG_LEVEL || 'info'
};