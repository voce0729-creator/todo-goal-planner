import { MongoMemoryReplSet } from "mongodb-memory-server";

export default async function setup() {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.TEST_MONGODB_BASE_URI = mongo.getUri();
  return async () => {
    await mongo.stop();
  };
}
