import { faker } from "@faker-js/faker"

export interface TestUser {
  name: string
  email: string
  password: string
}

export function createTestUser(overrides: Partial<TestUser> = {}): TestUser {
  return {
    name: faker.person.fullName(),
    email: `test-${crypto.randomUUID()}@example.com`,
    password: "TestPassword123!",
    ...overrides,
  }
}
