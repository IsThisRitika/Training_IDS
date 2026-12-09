
import { jest } from "@jest/globals";
import request from "supertest";
import bcrypt from "bcryptjs";

// Test environment configuration
process.env.JWT_SECRET = "sentinelids_test_secret_key_123456789";
process.env.COOKIE_SAME_SITE = "lax";

// Mock the User model so tests do not require MongoDB.
const mockFindOne = jest.fn();
const mockFindById = jest.fn();
const mockCreate = jest.fn();

jest.unstable_mockModule("../models/User.js", () => ({
  default: {
    findOne: mockFindOne,
    findById: mockFindById,
    create: mockCreate,
  },
}));

// Import the application after registering the mock.
const { default: app } = await import("../app.js");

// Simulate a Mongoose query.
// It supports both await User.findOne() and
// User.findOne().select("+password").
const mockQuery = (value) => ({
  select: jest.fn().mockResolvedValue(value),

  then(resolve, reject) {
    return Promise.resolve(value).then(resolve, reject);
  },
});

const sampleUser = {
  _id: "user123",
  name: "Test Student",
  email: "student@example.com",
  house: "Blue Team",
  role: "student",
};

describe("SentinelIDS Authentication Tests", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });


  // TEST 1: Invalid registration
  test("Should reject registration with invalid details", async () => {

    const response = await request(app)
      .post("/api/users/register")
      .send({
        name: "",
        email: "invalid-email",
        password: "123",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe(
      "Enter valid registration details."
    );

    expect(mockCreate).not.toHaveBeenCalled();

  });


  // TEST 2: Duplicate email registration
  test("Should reject registration with an already registered email", async () => {

    mockFindOne.mockReturnValue(
      mockQuery(sampleUser)
    );

    const response = await request(app)
      .post("/api/users/register")
      .send({
        name: "Another Student",
        email: "STUDENT@example.com",
        password: "StrongPass123!",
        house: "Blue Team",
      });

    expect(response.status).toBe(409);

    expect(response.body.message).toBe(
      "Email already registered."
    );

    expect(mockCreate).not.toHaveBeenCalled();

  });


  // TEST 3: Successful registration
  test("Should register a new user and generate an authentication cookie", async () => {

    mockFindOne.mockReturnValue(
      mockQuery(null)
    );

    mockCreate.mockImplementation(async (data) => ({
      ...data,
      _id: "newuser123",
    }));

    const response = await request(app)
      .post("/api/users/register")
      .send({
        name: "New Student",
        email: "newstudent@example.com",
        password: "StrongPass123!",
        house: "Blue Team",
      });

    expect(response.status).toBe(201);

    expect(response.body.message).toBe(
      "Registration successful."
    );

    expect(response.body.user.email).toBe(
      "newstudent@example.com"
    );

    expect(mockCreate).toHaveBeenCalledTimes(1);

    const savedUser = mockCreate.mock.calls[0][0];

    expect(savedUser.password).not.toBe(
      "StrongPass123!"
    );

    expect(
      await bcrypt.compare(
        "StrongPass123!",
        savedUser.password
      )
    ).toBe(true);

    const cookie = response.headers["set-cookie"].join(";");

    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toContain("hogwartsToken");

  });


  // TEST 4: Incorrect login credentials
  test("Should reject login with an incorrect password", async () => {

    const passwordHash = await bcrypt.hash(
      "CorrectPass123!",
      4
    );

    mockFindOne.mockReturnValue(
      mockQuery({
        ...sampleUser,
        password: passwordHash,
      })
    );

    const response = await request(app)
      .post("/api/users/login")
      .send({
        email: "student@example.com",
        password: "WrongPass123!",
      });

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Invalid email or password."
    );

    expect(response.headers["set-cookie"]).toBeUndefined();

  });


  // TEST 5: Login with unknown account
  test("Should reject login when the user does not exist", async () => {

    mockFindOne.mockReturnValue(
      mockQuery(null)
    );

    const response = await request(app)
      .post("/api/users/login")
      .send({
        email: "unknown@example.com",
        password: "SomePassword123!",
      });

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Invalid email or password."
    );

  });


  // TEST 6: Successful login
  test("Should authenticate a valid user and issue an HttpOnly JWT cookie", async () => {

    const passwordHash = await bcrypt.hash(
      "CorrectPass123!",
      4
    );

    mockFindOne.mockReturnValue(
      mockQuery({
        ...sampleUser,
        password: passwordHash,
      })
    );

    const response = await request(app)
      .post("/api/users/login")
      .send({
        email: "STUDENT@example.com",
        password: "CorrectPass123!",
      });

    expect(response.status).toBe(200);

    expect(response.body.message).toBe(
      "Login successful."
    );

    expect(response.body.user.email).toBe(
      "student@example.com"
    );

    const cookie = response.headers["set-cookie"].join(";");

    expect(cookie).toContain("hogwartsToken");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

  });


  // TEST 7: Protected user profile
  test("Should reject access to user profile without authentication", async () => {

    const response = await request(app)
      .get("/api/users/me");

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Please log in first."
    );

  });


  // TEST 8: Authenticated profile and logout
  test("Should allow authenticated profile access and clear the cookie on logout", async () => {

    const passwordHash = await bcrypt.hash(
      "CorrectPass123!",
      4
    );

    mockFindOne.mockReturnValue(
      mockQuery({
        ...sampleUser,
        password: passwordHash,
      })
    );

    mockFindById.mockReturnValue(
      mockQuery(sampleUser)
    );

    const agent = request.agent(app);

    // Login
    const loginResponse = await agent
      .post("/api/users/login")
      .send({
        email: "student@example.com",
        password: "CorrectPass123!",
      });

    expect(loginResponse.status).toBe(200);

    // Access protected profile
    const profileResponse = await agent
      .get("/api/users/me");

    expect(profileResponse.status).toBe(200);

    expect(profileResponse.body.user.email).toBe(
      "student@example.com"
    );

    // Logout
    const logoutResponse = await agent
      .post("/api/users/logout");

    expect(logoutResponse.status).toBe(200);

    expect(logoutResponse.body.message).toBe(
      "Logged out successfully."
    );

    expect(
      logoutResponse.headers["set-cookie"].join(";")
    ).toMatch(/Expires=/i);

  });

});
