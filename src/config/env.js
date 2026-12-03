module.exports = {
  port: Number(process.env.PORT) || 3000,
  pageSize: Number(process.env.PAGE_SIZE) || 10,
  logLevel: process.env.LOG_LEVEL || 'info'
};