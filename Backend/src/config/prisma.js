const { PrismaClient } = require("@prisma/client");

const basePrisma = new PrismaClient();

const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1008", "P1017"]);

const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        try {
          return await query(args);
        } catch (err) {
          if (err && TRANSIENT_CODES.has(err.code)) {
            await new Promise((r) => setTimeout(r, 450));
            return await query(args);
          }
          throw err;
        }
      }
    }
  }
});

module.exports = prisma;
